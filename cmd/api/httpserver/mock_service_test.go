package httpserver

import (
	"context"

	"github.com/scardozos/rottenbikes/internal/domain"
)

type MockService struct {
	RegisterFunc                     func(ctx context.Context, username, email string) (domain.MagicLink, error)
	CreateMagicLinkFunc              func(ctx context.Context, identifier string) (domain.MagicLink, string, error)
	ConfirmMagicLinkFunc             func(ctx context.Context, token string) (*domain.ConfirmResult, error)
	GetPosterByAPITokenFunc          func(ctx context.Context, token string) (*domain.AuthPoster, error)
	VerifyLoginCodeFunc              func(ctx context.Context, pollToken, code string) (*domain.ConfirmResult, error)
	RevokeAPITokenFunc               func(ctx context.Context, token string) error
	DeletePosterFunc                 func(ctx context.Context, posterID int64, deleteContent bool) error
	SearchPostersFunc                func(ctx context.Context, query string, limit int) ([]domain.PosterSummary, error)
	PurgePosterFunc                  func(ctx context.Context, adminPosterID, targetPosterID int64) error
	AdminDeleteBikeFunc              func(ctx context.Context, adminPosterID int64, bikeID string) error
	ListBikesFunc                    func(ctx context.Context, searchQuery, sortBy string, limit, offset int, includeTest bool, ratedBy int64) ([]domain.Bike, error)
	CreateBikeFunc                   func(ctx context.Context, numericalID string, hashID *string, isElectric, wasScanned bool, creatorID int64, creatorIsTest bool) (*domain.Bike, error)
	GetBikeFunc                      func(ctx context.Context, id string) (*domain.Bike, error)
	GetBikeByHashFunc                func(ctx context.Context, hashID string, posterID int64) (*domain.Bike, error)
	GetBikeDetailsFunc               func(ctx context.Context, id string, limit, offset int) (*domain.BikeDetails, error)
	UpdateBikeFunc                   func(ctx context.Context, id string, hashID *string, isElectric *bool, creatorID int64) error
	DeleteBikeFunc                   func(ctx context.Context, id string, creatorID int64) error
	ListRatingAggregatesByBikeFunc   func(ctx context.Context, bikeID string) ([]domain.RatingAggregate, error)
	ListReviewsWithRatingsByBikeFunc func(ctx context.Context, bikeID string, limit, offset int) ([]domain.ReviewWithRatings, error)
	CreateReviewWithRatingsFunc      func(ctx context.Context, in domain.CreateReviewInput) (int64, error)
	UpdateReviewWithRatingsFunc      func(ctx context.Context, in domain.UpdateReviewInput) error
	GetReviewWithRatingsByIDFunc     func(ctx context.Context, reviewID int64) (*domain.ReviewWithRatings, error)
	DeleteReviewFunc                 func(ctx context.Context, reviewID int64, posterID int64) error
	ListReviewsWithRatingsByUserFunc func(ctx context.Context, posterID int64, limit, offset int) ([]domain.ReviewWithRatings, error)
	HealthCheckFunc                  func(ctx context.Context) error
}

func (m *MockService) Register(ctx context.Context, username, email string) (domain.MagicLink, error) {
	return m.RegisterFunc(ctx, username, email)
}

func (m *MockService) CreateMagicLink(ctx context.Context, identifier string) (domain.MagicLink, string, error) {
	return m.CreateMagicLinkFunc(ctx, identifier)
}

func (m *MockService) ConfirmMagicLink(ctx context.Context, token string) (*domain.ConfirmResult, error) {
	return m.ConfirmMagicLinkFunc(ctx, token)
}

func (m *MockService) GetPosterByAPIToken(ctx context.Context, token string) (*domain.AuthPoster, error) {
	return m.GetPosterByAPITokenFunc(ctx, token)
}

func (m *MockService) VerifyLoginCode(ctx context.Context, pollToken, code string) (*domain.ConfirmResult, error) {
	return m.VerifyLoginCodeFunc(ctx, pollToken, code)
}

func (m *MockService) RevokeAPIToken(ctx context.Context, token string) error {
	if m.RevokeAPITokenFunc != nil {
		return m.RevokeAPITokenFunc(ctx, token)
	}
	return nil
}

func (m *MockService) DeletePoster(ctx context.Context, posterID int64, deleteContent bool) error {
	if m.DeletePosterFunc != nil {
		return m.DeletePosterFunc(ctx, posterID, deleteContent)
	}
	return nil
}

func (m *MockService) SearchPosters(ctx context.Context, query string, limit int) ([]domain.PosterSummary, error) {
	if m.SearchPostersFunc != nil {
		return m.SearchPostersFunc(ctx, query, limit)
	}
	return nil, nil
}

func (m *MockService) PurgePoster(ctx context.Context, adminPosterID, targetPosterID int64) error {
	if m.PurgePosterFunc != nil {
		return m.PurgePosterFunc(ctx, adminPosterID, targetPosterID)
	}
	return nil
}

func (m *MockService) AdminDeleteBike(ctx context.Context, adminPosterID int64, bikeID string) error {
	if m.AdminDeleteBikeFunc != nil {
		return m.AdminDeleteBikeFunc(ctx, adminPosterID, bikeID)
	}
	return nil
}

func (m *MockService) ListBikes(ctx context.Context, searchQuery, sortBy string, limit, offset int, includeTest bool, ratedBy int64) ([]domain.Bike, error) {
	if m.ListBikesFunc != nil {
		return m.ListBikesFunc(ctx, searchQuery, sortBy, limit, offset, includeTest, ratedBy)
	}
	return nil, nil
}

func (m *MockService) CreateBike(ctx context.Context, numericalID string, hashID *string, isElectric, wasScanned bool, creatorID int64, creatorIsTest bool) (*domain.Bike, error) {
	return m.CreateBikeFunc(ctx, numericalID, hashID, isElectric, wasScanned, creatorID, creatorIsTest)
}

func (m *MockService) GetBike(ctx context.Context, id string) (*domain.Bike, error) {
	return m.GetBikeFunc(ctx, id)
}

func (m *MockService) GetBikeByHash(ctx context.Context, hashID string, posterID int64) (*domain.Bike, error) {
	return m.GetBikeByHashFunc(ctx, hashID, posterID)
}

func (m *MockService) GetBikeDetails(ctx context.Context, id string, limit, offset int) (*domain.BikeDetails, error) {
	return m.GetBikeDetailsFunc(ctx, id, limit, offset)
}

func (m *MockService) UpdateBike(ctx context.Context, id string, hashID *string, isElectric *bool, creatorID int64) error {
	return m.UpdateBikeFunc(ctx, id, hashID, isElectric, creatorID)
}

func (m *MockService) DeleteBike(ctx context.Context, id string, creatorID int64) error {
	return m.DeleteBikeFunc(ctx, id, creatorID)
}

func (m *MockService) ListRatingAggregatesByBike(ctx context.Context, bikeID string) ([]domain.RatingAggregate, error) {
	return m.ListRatingAggregatesByBikeFunc(ctx, bikeID)
}

func (m *MockService) ListReviewsWithRatingsByBike(ctx context.Context, bikeID string, limit, offset int) ([]domain.ReviewWithRatings, error) {
	if m.ListReviewsWithRatingsByBikeFunc != nil {
		return m.ListReviewsWithRatingsByBikeFunc(ctx, bikeID, limit, offset)
	}
	return nil, nil
}

func (m *MockService) ListReviewsWithRatingsByUser(ctx context.Context, posterID int64, limit, offset int) ([]domain.ReviewWithRatings, error) {
	if m.ListReviewsWithRatingsByUserFunc != nil {
		return m.ListReviewsWithRatingsByUserFunc(ctx, posterID, limit, offset)
	}
	return nil, nil
}

func (m *MockService) CreateReviewWithRatings(ctx context.Context, in domain.CreateReviewInput) (int64, error) {
	return m.CreateReviewWithRatingsFunc(ctx, in)
}

func (m *MockService) UpdateReviewWithRatings(ctx context.Context, in domain.UpdateReviewInput) error {
	return m.UpdateReviewWithRatingsFunc(ctx, in)
}

func (m *MockService) GetReviewWithRatingsByID(ctx context.Context, reviewID int64) (*domain.ReviewWithRatings, error) {
	return m.GetReviewWithRatingsByIDFunc(ctx, reviewID)
}

func (m *MockService) DeleteReview(ctx context.Context, reviewID int64, posterID int64) error {
	return m.DeleteReviewFunc(ctx, reviewID, posterID)
}

func (m *MockService) HealthCheck(ctx context.Context) error {
	if m.HealthCheckFunc != nil {
		return m.HealthCheckFunc(ctx)
	}
	return nil
}
