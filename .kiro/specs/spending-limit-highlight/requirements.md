# Requirements Document

## Introduction

The Spending Limit Highlight feature allows users of the Expense & Budget Visualizer to set a personal spending limit. When total spending reaches or exceeds that limit, the app visually highlights the breach — turning the balance display red and showing an inline warning message — so users are immediately aware they have exceeded their budget. The limit is persisted in browser Local Storage so it survives page refreshes. All changes are confined to the three existing files: `index.html`, `css/style.css`, and `js/app.js`.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Spending_Limit**: A positive numeric value, set by the user, representing the maximum total spending amount before a visual warning is triggered.
- **Total_Spending**: The sum of all transaction amounts currently held in the App.
- **Limit_Manager**: The client-side logic inside `js/app.js` responsible for reading, writing, validating, and applying the Spending_Limit.
- **Balance_Display**: The `<div id="balance-display">` element that shows the current Total_Spending.
- **Warning_Banner**: An inline UI element rendered below the Balance_Display that communicates a spending limit breach to the user.
- **Limit_Input**: The form control in the summary section that allows the user to enter or update the Spending_Limit.
- **Storage**: The browser's Local Storage API used to persist the Spending_Limit.
- **Breach**: The state where Total_Spending is greater than or equal to the Spending_Limit.

---

## Requirements

### Requirement 1: Set a Spending Limit

**User Story:** As a user, I want to enter a spending limit in the summary section, so that the app knows when my total spending has gone too far.

#### Acceptance Criteria

1. THE App SHALL render a Limit_Input field and an associated label inside the summary section (`#summary-section`), below the Balance_Display.
2. THE Limit_Input SHALL accept only positive numeric values.
3. WHEN the user submits a new value via the Limit_Input, THE Limit_Manager SHALL validate that the value is a finite positive number.
4. IF the value entered in the Limit_Input is not a finite positive number, THEN THE Limit_Manager SHALL ignore the submission and display an inline validation message adjacent to the Limit_Input.
5. WHEN the user submits a valid value via the Limit_Input, THE Limit_Manager SHALL store the Spending_Limit in Storage under a dedicated key.
6. WHEN the App loads and a valid Spending_Limit exists in Storage, THE Limit_Manager SHALL restore the Spending_Limit and populate the Limit_Input with the stored value.

---

### Requirement 2: Visual Highlight on Breach

**User Story:** As a user, I want the balance display to turn red when I exceed my spending limit, so that I can immediately see that I have gone over budget.

#### Acceptance Criteria

1. WHEN a Breach occurs, THE Balance_Display SHALL apply a red foreground color to its text.
2. WHEN a Breach occurs, THE App SHALL render the Warning_Banner below the Balance_Display containing a human-readable message that includes the Spending_Limit value.
3. WHILE a Breach is active, THE Warning_Banner SHALL remain visible and the Balance_Display SHALL retain its red foreground color.
4. WHEN Total_Spending falls below the Spending_Limit (e.g. after a transaction is deleted), THE Balance_Display SHALL revert to its default foreground color.
5. WHEN Total_Spending falls below the Spending_Limit, THE Warning_Banner SHALL be hidden.
6. WHEN no Spending_Limit has been set, THE App SHALL display the Balance_Display in its default style with no Warning_Banner visible.

---

### Requirement 3: Highlight Updates in Real Time

**User Story:** As a user, I want the visual highlight to update immediately whenever I add or remove a transaction, so that the feedback is always current.

#### Acceptance Criteria

1. WHEN a transaction is added and Total_Spending reaches or exceeds the Spending_Limit, THE App SHALL apply the Breach visual state within the same render cycle as the transaction addition.
2. WHEN a transaction is deleted and Total_Spending drops below the Spending_Limit, THE App SHALL remove the Breach visual state within the same render cycle as the transaction deletion.
3. WHEN the user sets a new Spending_Limit, THE App SHALL immediately evaluate whether a Breach exists and update the visual state accordingly.

---

### Requirement 4: Spending Limit Persistence

**User Story:** As a user, I want my spending limit to be remembered across page refreshes, so that I do not have to re-enter it every time I visit the app.

#### Acceptance Criteria

1. WHEN the user sets a valid Spending_Limit, THE Limit_Manager SHALL write the Spending_Limit value to Storage under a dedicated key separate from the transactions key.
2. WHEN the App loads, THE Limit_Manager SHALL read the Spending_Limit from Storage and apply it before the first render.
3. IF no Spending_Limit value exists in Storage, THEN THE Limit_Manager SHALL treat the Spending_Limit as unset and render no Breach state.
4. IF the value read from Storage is not a finite positive number, THEN THE Limit_Manager SHALL treat the Spending_Limit as unset and remove the invalid value from Storage.

---

### Requirement 5: Accessibility

**User Story:** As a user relying on assistive technologies, I want the spending limit input and warning to be fully accessible, so that I can use this feature with a keyboard or screen reader.

#### Acceptance Criteria

1. THE Limit_Input SHALL be a native `<input type="number">` element with an associated `<label>` linked via matching `for` and `id` attributes.
2. THE Warning_Banner SHALL be rendered as an element with `role="alert"` and `aria-live="polite"` so that screen readers announce the breach automatically.
3. WHEN the Warning_Banner is hidden, THE App SHALL set its content to empty or apply `aria-hidden="true"` so that screen readers do not announce stale content.
4. THE Limit_Input SHALL be keyboard-focusable and operable without a mouse.

---

### Requirement 6: Technology and Structure Constraints

**User Story:** As a developer, I want the spending limit feature to follow the existing structural rules of the app, so that the codebase stays clean and maintainable.

#### Acceptance Criteria

1. THE Limit_Manager SHALL be implemented inside the existing `js/app.js` IIFE with no additional JavaScript files.
2. THE Breach visual styles SHALL be implemented inside the existing `css/style.css` file using a CSS class (e.g. `.balance--over-limit`), with no additional CSS files.
3. THE Limit_Input and Warning_Banner SHALL be added to the existing `index.html` with no additional HTML files.
4. THE Limit_Manager SHALL use the existing `escapeHtml` utility when rendering any user-supplied value into the DOM.
