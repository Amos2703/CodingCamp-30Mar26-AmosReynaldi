# Requirements Document

## Introduction

A client-side Expense & Budget Visualizer web app built with HTML, CSS, and Vanilla JavaScript. Users can log expense transactions with a name, amount, and category. The app displays a running total balance, a scrollable transaction list, and a live pie chart showing spending distribution by category. All data is persisted in browser Local Storage with no backend required.

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single expense entry consisting of an item name, amount, and category.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Input_Form**: The HTML form used to capture a new transaction's fields before submission.
- **Balance_Display**: The UI element that shows the computed total of all transaction amounts.
- **Chart**: The pie chart visualizing spending distribution across categories.
- **Storage**: The browser's Local Storage API used to persist transaction data.
- **Validator**: The client-side logic that checks Input_Form fields before a transaction is saved.
- **Category**: One of the three predefined expense groupings — Food, Transport, or Fun.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in an expense form and submit it, so that the transaction is recorded and visible in the list.

#### Acceptance Criteria

1. THE Input_Form SHALL provide fields for Item Name (text), Amount (numeric), and Category (select: Food, Transport, Fun).
2. WHEN the user submits the Input_Form with all fields filled and a valid positive Amount, THE App SHALL add the transaction to the Transaction_List and persist it to Storage.
3. WHEN a transaction is successfully added, THE Input_Form SHALL reset all fields to their default empty state.
4. IF the user submits the Input_Form with one or more empty fields, THEN THE Validator SHALL display an inline error message indicating which fields are missing.

---

### Requirement 2: View Transaction List

**User Story:** As a user, I want to see all my recorded expenses in a list, so that I can review what I have spent.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each transaction showing its Item Name, Amount, and Category.
2. WHILE transactions exist in Storage, THE Transaction_List SHALL render all stored transactions on page load.
3. THE Transaction_List SHALL be scrollable when the number of transactions exceeds the visible area.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can remove incorrect or unwanted entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a delete control for each transaction entry.
2. WHEN the user activates the delete control for a transaction, THE App SHALL remove that transaction from the Transaction_List and from Storage.

---

### Requirement 4: Total Balance Display

**User Story:** As a user, I want to see my total spending at a glance, so that I know how much I have spent overall.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all transaction amounts.
2. WHEN a transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
4. WHILE no transactions exist, THE Balance_Display SHALL show a total of 0.

---

### Requirement 5: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL render a pie chart displaying the proportion of total spending for each Category that has at least one transaction.
2. WHEN a transaction is added, THE Chart SHALL update automatically to reflect the new category totals.
3. WHEN a transaction is deleted, THE Chart SHALL update automatically to reflect the revised category totals.
4. WHERE a charting library is used, THE App SHALL load it via a CDN `<script>` tag (e.g. Chart.js or any equivalent simple chart library) with no build step required.

---

### Requirement 6: Data Persistence

**User Story:** As a user, I want my transactions to be saved between sessions, so that I do not lose my data when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN a transaction is added, THE App SHALL write the updated transaction list to Storage.
2. WHEN a transaction is deleted, THE App SHALL write the updated transaction list to Storage.
3. WHEN the App loads, THE App SHALL read all transactions from Storage and restore the Transaction_List, Balance_Display, and Chart to the state matching the stored data.

---

### Requirement 7: Technology and Structure Constraints

**User Story:** As a developer, I want the app to follow defined structural rules, so that the codebase stays clean and maintainable.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no server-side backend.
2. THE App SHALL contain exactly one CSS file located inside a `css/` directory.
3. THE App SHALL contain exactly one JavaScript file located inside a `js/` directory.
4. THE App SHALL function correctly in current stable releases of Chrome, Firefox, Edge, and Safari.
