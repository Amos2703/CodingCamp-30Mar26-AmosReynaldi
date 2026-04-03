# Requirements Document

## Introduction

A dark mode / light mode toggle feature for the Expense & Budget Visualizer web app. Users can switch between a light theme (the current default) and a dark theme using a button in the app header. The selected theme preference is persisted in browser Local Storage so it is restored automatically on subsequent page loads.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Theme**: The active visual color scheme applied to the App — either `light` or `dark`.
- **Toggle_Button**: The UI control in the header that switches the active Theme between light and dark.
- **Theme_Manager**: The client-side logic responsible for applying, persisting, and restoring the Theme.
- **Storage**: The browser's Local Storage API used to persist the Theme preference.
- **Dark_Theme**: The visual style where the App uses dark background colors and light foreground colors.
- **Light_Theme**: The visual style where the App uses light background colors and dark foreground colors (the existing default).

---

## Requirements

### Requirement 1: Theme Toggle Button

**User Story:** As a user, I want a button in the app header that switches between dark and light mode, so that I can choose the visual theme that is most comfortable for me.

#### Acceptance Criteria

1. THE App SHALL render the Toggle_Button inside the header, visible at all times.
2. WHEN the user activates the Toggle_Button while the Light_Theme is active, THE Theme_Manager SHALL apply the Dark_Theme to the App.
3. WHEN the user activates the Toggle_Button while the Dark_Theme is active, THE Theme_Manager SHALL apply the Light_Theme to the App.
4. THE Toggle_Button SHALL display a label or icon that reflects the Theme that will be applied on the next activation (e.g. "Dark Mode" when light is active, "Light Mode" when dark is active).

---

### Requirement 2: Dark Theme Visual Styles

**User Story:** As a user, I want the dark theme to apply consistent dark colors across all sections of the app, so that the entire interface is comfortable to use in low-light environments.

#### Acceptance Criteria

1. WHEN the Dark_Theme is active, THE App SHALL apply a dark background color and a light foreground color to the `<body>` element.
2. WHEN the Dark_Theme is active, THE App SHALL apply dark background and light foreground colors to the header, section cards, form inputs, and transaction list items.
3. WHEN the Dark_Theme is active, THE App SHALL maintain sufficient color contrast between text and background colors across all visible UI elements.
4. WHEN the Dark_Theme is active, THE App SHALL preserve all existing layout, spacing, and typography without modification.

---

### Requirement 3: Theme Persistence

**User Story:** As a user, I want my theme preference to be remembered across page refreshes, so that I do not have to re-select my preferred theme every time I visit the app.

#### Acceptance Criteria

1. WHEN the user activates the Toggle_Button, THE Theme_Manager SHALL write the newly active Theme value to Storage under a dedicated key.
2. WHEN the App loads, THE Theme_Manager SHALL read the Theme value from Storage and apply the stored Theme before the page is rendered to the user.
3. IF no Theme value exists in Storage, THEN THE Theme_Manager SHALL apply the Light_Theme as the default.
4. IF the value read from Storage is not a recognised Theme value, THEN THE Theme_Manager SHALL apply the Light_Theme as the default and overwrite the invalid value in Storage.

---

### Requirement 4: System Preference Detection

**User Story:** As a user, I want the app to respect my operating system's dark mode preference on first visit, so that the app feels consistent with the rest of my system without any manual configuration.

#### Acceptance Criteria

1. WHEN the App loads for the first time and no Theme value exists in Storage, THE Theme_Manager SHALL check the `prefers-color-scheme` media query.
2. IF the `prefers-color-scheme` media query resolves to `dark` and no Theme value exists in Storage, THEN THE Theme_Manager SHALL apply the Dark_Theme as the initial Theme.
3. WHEN the user explicitly activates the Toggle_Button, THE Theme_Manager SHALL store the user's explicit choice in Storage, overriding any future system preference detection.

---

### Requirement 5: Accessibility

**User Story:** As a user relying on assistive technologies, I want the toggle button to be fully accessible, so that I can use the theme toggle with a keyboard or screen reader.

#### Acceptance Criteria

1. THE Toggle_Button SHALL be a native `<button>` element so that it is keyboard-focusable and activatable via the Enter and Space keys.
2. THE Toggle_Button SHALL include an `aria-label` attribute that describes the action it will perform (e.g. "Switch to dark mode" or "Switch to light mode").
3. WHEN the Theme changes, THE Toggle_Button's `aria-label` SHALL be updated to reflect the new available action.
4. WHEN the Dark_Theme is active, THE Toggle_Button SHALL have an `aria-pressed` attribute set to `"true"`; WHEN the Light_Theme is active, THE Toggle_Button SHALL have an `aria-pressed` attribute set to `"false"`.

---

### Requirement 6: Technology and Structure Constraints

**User Story:** As a developer, I want the dark mode feature to follow the existing structural rules of the app, so that the codebase stays clean and maintainable.

#### Acceptance Criteria

1. THE Theme_Manager SHALL be implemented inside the existing `js/app.js` IIFE with no additional JavaScript files.
2. THE Dark_Theme styles SHALL be implemented inside the existing `css/style.css` file using a CSS class applied to the `<body>` element (e.g. `body.dark`), with no additional CSS files.
3. THE Toggle_Button SHALL be added to the existing `index.html` header with no additional HTML files.
4. THE App SHALL apply the correct Theme before the first paint by adding the theme class synchronously during page load, preventing a flash of the wrong theme.
