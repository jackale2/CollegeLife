# CollegeLife Organizer - Skills & Technologies

This document outlines the core skills, technologies, and practices demonstrated in the **CollegeLife Organizer** mobile application project.

## Core Technologies & Frameworks
- **[React Native](https://reactnative.dev/):** Building the native mobile application interface and business logic for Android and iOS using a single codebase.
- **[Expo (SDK 55)](https://expo.dev/):** Leveraging the Expo framework for rapid development, utilizing its robust set of libraries and tools (EAS Build, Expo Router, etc.).
- **[TypeScript](https://www.typescriptlang.org/):** Implementing static typing throughout the project to reduce bugs, improve code maintainability, and enhance developer experience.

## Architecture & Navigation
- **[Expo Router](https://docs.expo.dev/router/introduction/):** File-based routing for React Native, managing complex application navigation flows, screens, and deep linking.
- **Component-Driven Architecture:** Creating modular, reusable UI components for a consistent and maintainable codebase.

## UI/UX & Animations
- **Modern UI/UX Design:** Implementing a clean, minimal, and academic-focused interface with a calm color palette, soft shadows, and clear typography hierarchy.
- **Micro-Interactions & Animations:** Utilizing **React Native Reanimated** and **React Native Gesture Handler** for smooth, 60fps animations, interactive gestures (e.g., swipe-to-delete), and dynamic progress bars.
- **Responsive & Adaptive Design:** Handling various screen sizes, notches, and providing full support for both **LTR (English)** and **RTL (Arabic)** layouts.
- **Custom Fonts & Typography:** Integrating Google Fonts (e.g., Lexend) via Expo Font for polished typography.
- **SVG Integration:** Using **React Native SVG** for scalable, performant icons and visual elements.

## Data Management & Utilities
- **Local Storage:** Utilizing **AsyncStorage** (`@react-native-async-storage/async-storage`) for persistent, offline-first data storage (tasks, exams, preferences) on the device.
- **Time & Date Handling:** Integrating community datetime pickers and providing localized time/date formatting.

## Build & Deployment
- **Expo Application Services (EAS):** Using EAS CLI for building standalone Android APKs (`eas build -p android --profile preview`), managing project configuration, and setting up release pipelines.
