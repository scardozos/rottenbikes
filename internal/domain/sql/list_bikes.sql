SELECT 
	b.numerical_id, 
	b.hash_id, 
	b.is_electric, 
	b.was_scanned,
	b.created_ts, 
	b.updated_ts,
	ra.average_rating,
	mine.my_rating,
	mine.my_rated_at,
	rs.max_created_ts AS last_rated_at
FROM bikes b
LEFT JOIN rating_aggregates ra 
	ON b.numerical_id = ra.bike_numerical_id 
	AND ra.subcategory = 'overall'
LEFT JOIN LATERAL (
    SELECT COUNT(*) as review_count, MAX(created_ts) as max_created_ts 
    FROM reviews r 
    WHERE r.bike_numerical_id = b.numerical_id
) rs ON TRUE
-- The viewer's own latest review of the bike, only when filtering by rater ($6 > 0).
LEFT JOIN LATERAL (
    SELECT rr.score AS my_rating, r.created_ts AS my_rated_at
    FROM reviews r
    LEFT JOIN review_ratings rr
        ON rr.review_id = r.review_id
        AND rr.subcategory = 'overall'
    WHERE r.bike_numerical_id = b.numerical_id
        AND r.poster_id = $6::bigint
    ORDER BY r.created_ts DESC, r.review_id DESC
    LIMIT 1
) mine ON $6::bigint > 0
WHERE 
	-- Test bikes (E2E suite) are only listed for test accounts.
	($5::bool OR NOT b.is_test) AND
	($6::bigint = 0 OR mine.my_rated_at IS NOT NULL) AND
	($3::text = '' OR b.numerical_id ILIKE '%' || $3::text || '%' OR b.hash_id ILIKE '%' || $3::text || '%')
ORDER BY 
    CASE WHEN $4::text = 'rating' THEN ra.average_rating END DESC NULLS LAST,
    CASE WHEN $4::text = 'most_reviewed' THEN COALESCE(rs.review_count, 0) END DESC,
    -- mine.my_rated_at is only set when filtering by rater: "recent" then means when they rated it.
    CASE WHEN $4::text = 'recent' THEN COALESCE(mine.my_rated_at, rs.max_created_ts, b.created_ts) END DESC,
	b.numerical_id
LIMIT (CASE WHEN $1::int >= 0 THEN $1::int ELSE NULL END)
OFFSET (CASE WHEN $2::int >= 0 THEN $2::int ELSE 0 END)
