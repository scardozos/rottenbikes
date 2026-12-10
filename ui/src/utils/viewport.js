import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';

export const headerTitleInset = (windowWidth, maxWidth, gutter = 16) =>
    Math.max(0, (windowWidth - maxWidth) / 2 - gutter);

// Lines a stack header's title up with a centred content column of maxWidth
// (whose own left edge sits at the screen edge plus `gutter` on narrow screens).
export const useHeaderTitleInset = (navigation, maxWidth, gutter = 16) => {
    const { width } = useWindowDimensions();
    const inset = headerTitleInset(width, maxWidth, gutter);
    useEffect(() => {
        navigation.setOptions({ headerTitleContainerStyle: { paddingLeft: inset } });
    }, [navigation, inset]);
};
