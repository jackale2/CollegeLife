import { Redirect } from 'expo-router';
import { useAppTheme } from '../contexts/ThemeContext';

export default function Index() {
    const { settings } = useAppTheme();

    if (!settings.onboardingComplete) {
        return <Redirect href="/onboarding" />;
    }
    return <Redirect href="/(tabs)/dashboard" />;
}
