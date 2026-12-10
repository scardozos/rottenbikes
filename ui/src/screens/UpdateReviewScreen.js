import React, { useState, useEffect, useContext } from 'react';
import { Alert, Platform } from 'react-native';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThemeContext } from '../context/ThemeContext';
import { useHeaderTitleInset } from '../utils/viewport';
import { LanguageContext } from '../context/LanguageContext';
import { ReviewForm } from '../components/ReviewForm';

const UpdateReviewScreen = ({ route, navigation }) => {
    const { reviewId } = route.params;
    const { showToast } = useToast();
    const { theme } = useContext(ThemeContext);
    // Line the header title up with the form column on wide screens.
    useHeaderTitleInset(navigation, theme.layout.contentMax);
    const { t } = useContext(LanguageContext);

    // Subcategories
    const [breaks, setBreaks] = useState(0);
    const [seat, setSeat] = useState(0);
    const [sturdiness, setSturdiness] = useState(0);
    const [power, setPower] = useState(0);
    const [pedals, setPedals] = useState(0);

    const [comment, setComment] = useState('');
    const [bikeNumber, setBikeNumber] = useState(null);
    const [loading, setLoading] = useState(true);

    const validRatings = [breaks, seat, sturdiness, power, pedals].filter(r => r > 0);
    const overall = validRatings.length > 0 ? validRatings.reduce((a, b) => a + b, 0) / validRatings.length : null;

    useEffect(() => {
        const fetchReview = async () => {
            try {
                const res = await api.get(`/reviews/${reviewId}`);
                const data = res.data;
                setBikeNumber(data.bike_numerical_id || null);
                setBreaks(data.ratings?.breaks || 0);
                setSeat(data.ratings?.seat || 0);
                setSturdiness(data.ratings?.sturdiness || 0);
                setPower(data.ratings?.power || 0);
                setPedals(data.ratings?.pedals || 0);
                setComment(data.comment || '');
            } catch (e) {
                console.error(e);
                showToast(t('error_fetching_bike'), "error"); // Reuse error msg or add new one
                navigation.goBack();
            } finally {
                setLoading(false);
            }
        };
        fetchReview();
    }, [reviewId, navigation, showToast, t]);

    const handleSubmit = async () => {
        const ratings = [breaks, seat, sturdiness, power, pedals];
        const hasRating = ratings.some(r => r > 0);

        if (!hasRating) {
            showToast(t('please_rate'), "error");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                comment: comment,
                overall: overall ? Math.round(overall) : undefined
            };

            // Only include non-null ratings in payload
            if (breaks > 0) payload.breaks = breaks;
            if (seat > 0) payload.seat = seat;
            if (sturdiness > 0) payload.sturdiness = sturdiness;
            if (power > 0) payload.power = power;
            if (pedals > 0) payload.pedals = pedals;

            await api.put(`/reviews/${reviewId}`, payload);

            showToast(t('review_updated_success'), "success");

            // Go back
            navigation.goBack();
        } catch (e) {
            console.error(e);
            const errMsg = e.response?.data?.error || t('failed_update_review');
            showToast(errMsg, "error");
        } finally {
            setLoading(false);
        }
    };

    const performDelete = async () => {
        setLoading(true);
        try {
            await api.delete(`/reviews/${reviewId}`);
            showToast(t('review_deleted_success'), "success");
            navigation.goBack();
        } catch (e) {
            console.error(e);
            showToast(e.response?.data?.error || t('failed_delete_review'), "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm(t('delete_review_confirm'));
            if (confirmed) {
                performDelete();
            }
        } else {
            Alert.alert(
                t('delete_review_title'),
                t('delete_review_confirm'),
                [
                    { text: t('cancel'), style: 'cancel' },
                    {
                        text: t('delete'),
                        style: 'destructive',
                        onPress: performDelete
                    }
                ]
            );
        }
    };

    return (
        <ReviewForm
            title={bikeNumber ? t('bike_number', { numerical_id: bikeNumber }) : null}
            breaks={breaks} setBreaks={setBreaks}
            seat={seat} setSeat={setSeat}
            sturdiness={sturdiness} setSturdiness={setSturdiness}
            power={power} setPower={setPower}
            pedals={pedals} setPedals={setPedals}
            overall={overall}
            comment={comment} setComment={setComment}
            onSubmit={handleSubmit}
            onDelete={handleDelete}
            loading={loading}
            submitButtonText={t('update_review_button')}
            t={t} theme={theme}
        />
    );
};

export default UpdateReviewScreen;
