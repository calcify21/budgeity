# Budgeity: Product User & Feature Guide

This document is a comprehensive, page-by-page Product User & Feature Guide for Budgeity. It serves as a master reference for understanding the user experience, visual layouts, interactions, and data entries across the application.

---

## 1. Dashboard (`Dashboard.tsx`)

### Screen Purpose & Feature Overview
The Dashboard serves as the financial command center of Budgeity. It provides users with an instant, customizable snapshot of their overall financial health, active wallets, and current savings goals. By leveraging a highly dynamic layout, users can drag, drop, and toggle various widgets to prioritize the metrics that matter most to them, whether they are managing personal finances or collaborating within a household workspace.

### Complete Visual Interface Map
- **Welcome Banner & Header**: Displays a high-level greeting and the current workspace context. If the user is in a household, a prominent "Household Banner" shows the active household name, active member avatars, and a quick-manage button.
- **Time Period Filter**: A date-range picker rendering custom dates or preset periods (e.g., "This Month", "Last 30 Days").
- **Customizable Widget Grid**: The core layout engine containing up to 13 unique widgets (e.g., Net Worth, Wallet Overview, Monthly Spending, Budget Progress, Active Goals).
- **Edit Mode Toolbar**: A sticky or inline control bar that appears when customizing the layout, revealing "Reset", "Cancel", and "Save Layout" actions.
- **Available Widgets Tray**: A repository of disabled or hidden widgets that users can add back to their dashboard grid.
- **Security Alert**: A conditional warning banner that appears if the user's App Lock PIN/Pattern was recently reset, prompting them to secure their app.

### Every Single User Interaction & Touchpoint
- **Edit Layout Toggle**: Clicking the "Edit" button transforms the dashboard into a drag-and-drop canvas. Widget borders highlight, and drag handles appear on the top-left of each card.
- **Widget Drag & Drop**: Users can click and hold the drag handle on any widget to rearrange its vertical order. A translucent preview follows the cursor until dropped into a new slot.
- **Widget Removal**: Clicking the red "X" icon on the top-right of a widget instantly removes it from the active grid and sends it to the "Available Widgets" tray.
- **Widget Addition**: Clicking any pill-shaped button in the "Available Widgets" tray instantly restores that widget to the bottom of the active grid.
- **Time Range Selection**: Selecting a new period from the top-right dropdown instantly recalculates all active widgets to reflect the chosen timeframe.
- **Household Banner Click**: Tapping anywhere on the Household banner navigates the user to the detailed Household Settings page.
- **Layout Actions**: Clicking "Save Layout" confirms the new widget arrangement. Clicking "Reset" reverts to the factory default dashboard layout.

### Input Forms & Database Submissions
- **Time Period Variables**: Modifying the time range saves the user's preference (`this_month`, `last_30_days`, etc.) to local storage so their dashboard remains consistent across sessions.
- **Layout State Submission**: Saving the dashboard arrangement submits an array of widget IDs and their enabled/disabled status to the backend context, permanently updating the user's customized layout profile.

---

## 2. Transactions (`Transactions.tsx`)

### Screen Purpose & Feature Overview
The Transactions page is the central ledger where users track and filter their cash flows. It offers a detailed chronological view of all incomes, expenses, and transfers. With powerful filtering tools, behavioral insights, and bulk-editing capabilities, users can quickly identify spending patterns, locate specific purchases, and manage their transaction history efficiently.

### Complete Visual Interface Map
- **Search & Filter Header**: A sticky top bar containing a global search input field, a primary "Filters" button (which shows an active pulse indicator when filters are applied), and bulk-action buttons ("Select All", "Delete All").
- **Behavioral Stats Cards**: Three dynamic insight cards appearing at the top of the ledger:
  - *Behavioral Stats*: Total transaction count, average value, highest expense, and top spending category.
  - *Spending Velocity*: A trend indicator showing whether recent spending has accelerated or decelerated.
  - *Highest Spend Day*: Highlights the specific day of the week the user spends the most money on average.
- **Chronological Ledger**: A vertically scrolling list where transactions are grouped cleanly by date (e.g., "Today", "Yesterday", "Oct 12").
- **Transaction Rows**: Each list item displays a category icon (color-coded), the category name, sub-category path, optional note, wallet source/destination, and the monetary amount (green for income, dark for expense).
- **Selection Checkboxes**: Hidden by default but revealed on hover or when selection mode is active, allowing users to select rows.
- **Empty State**: A friendly graphic and message prompting the user to adjust filters if no transactions match their search.

### Every Single User Interaction & Touchpoint
- **Search Input**: Typing in the search bar instantly filters the ledger below by category name or transaction notes.
- **Filters Button Click**: Opens an advanced modal overlay to tweak transaction types, wallets, categories, date ranges, and min/max amount sliders.
- **Row Click (View Mode)**: Clicking a transaction row expands a detailed modal showing exact timestamps, category visuals, and attached notes.
- **Checkbox Toggle (Select Mode)**: Clicking the circular checkbox area on a row selects it. Users can Shift-Click to select a large batch of continuous rows instantly.
- **Group Select**: Clicking "Select All" next to a date header highlights every transaction for that specific day.
- **Bulk Action Execution**: Clicking the "Delete All" button (visible only when items are selected) triggers a destructive confirmation modal.
- **Eye Icon Hover**: Hovering over a row reveals a quick "View" eye icon on desktop screens.

### Input Forms & Database Submissions
- **Filter Form Adjustments**: Adjusting the min/max amount sliders or selecting a new date boundary immediately filters the local view but does not permanently mutate database records.
- **Bulk Deletion Submission**: Confirming a bulk delete submits an array of transaction IDs to the database, permanently erasing them from the ledger and recalculating wallet balances.

---

## 3. Budgets (`Budgets.tsx`)

### Screen Purpose & Feature Overview
The Budgets screen empowers users to set and monitor spending limits on specific categories or overall wallets. By visually tracking exactly how much money is left in a monthly or weekly cycle, users can curb overspending. The page leverages predictive analytics to warn users if their current daily spending velocity will cause them to breach their budget before the period ends.

### Complete Visual Interface Map
- **Header & Add Button**: A simple title area alongside a prominent "Create Budget" button.
- **Critical Alerts Banner**: A dynamic warning section that appears at the top if any budgets are currently exceeded (Red Danger) or dangerously close to their limit (Amber Warning).
- **Budget Cards Grid**: A collection of visually distinct cards representing each active budget limit.
- **Card Header**: Displays the budget name, category icon, assigned wallet, and billing cycle (Monthly/Weekly).
- **Financial Readout**: A large typography readout of the "Spent" amount next to a smaller "Total Limit" and "Amount Left/Over" indicator.
- **Progress Bar**: A horizontal gauge that fills up as money is spent. It smoothly transitions colors from Emerald (Safe) to Amber (Warning) to Rose (Danger).
- **Predictive Risk Engine**: A footer on each card showing the days left in the cycle, a projected total spend based on current habits, and an automated risk badge ("Safe", "At Risk", "Critical").

### Every Single User Interaction & Touchpoint
- **Card Click**: Clicking anywhere on a Budget Card opens a detailed breakdown modal showing the specific transactions contributing to that budget.
- **Quick Action Hover**: Hovering over a card reveals quick-edit (Pencil) and quick-delete (Trash) icons in the top right corner.
- **Create Budget Click**: Taps on "Create Budget" summon an empty form modal to define a new spending limit.
- **Alert Banner Interaction**: The alert banners automatically stack and resize using fluid animations as budgets enter warning thresholds.

### Input Forms & Database Submissions
- **Budget Deletion**: Confirming a deletion removes the budget boundary from the database, though the underlying transactions remain unaffected.
- **Budget Creation Form**: *(Handled via the BudgetModal component)* Defines the category target, monetary limit, period timeframe, and attached wallet, submitting a new tracking object to the Firestore database.

---

## 4. Analytics (`Analytics.tsx`)

### Screen Purpose & Feature Overview
Analytics is the most robust data visualization surface in Budgeity. It provides deep, actionable insights into the user's financial behaviors through an entirely modular and customizable interface. Users can organize various charts and metrics into categorized "Sections" (e.g., Spending Behavior, Budget Control, Smart Insights) to tailor the reporting to their exact preferences.

### Complete Visual Interface Map
- **Master Control Bar**: A top navigation area housing the Time Period Picker, Wallet Filter dropdown, and (in household mode) a Member Filter dropdown.
- **Edit Mode & Layout Builder**: Buttons to "Edit" the layout, revealing a highly sophisticated drag-and-drop workspace.
- **Section Containers**: Large, visually grouped bounding boxes (e.g., "Financial Health", "Spending Behavior") holding individual chart widgets.
- **Widget Cards**: Individual data blocks rendering specific graphs like Pie Charts (Category Distribution), Heatmaps (Spending by Day), Bar Charts (Expenses Over Time), and abstract metrics (Must vs Need vs Want).
- **Hidden Widget Tray**: A compact list of disabled charts that users can inject into their active sections.

### Every Single User Interaction & Touchpoint
- **Global Filters**: Changing the Wallet or Date Range dropdowns instantly triggers a complete re-render of every single chart and metric on the screen to reflect the isolated data.
- **Section Reordering (Edit Mode)**: Users can grab the handle on a section title to drag the entire cluster of charts up or down the page hierarchy.
- **Section Renaming**: Users can click directly on a section title text (e.g., "Spending Behavior") to type and rename it on the fly.
- **Widget Dragging & Dropping**: Users can drag a chart out of one section and drop it into an entirely different section. The layout fluidly adapts and snaps the chart into the new grid.
- **Chart Drill-Down**: Clicking specific slices on a pie chart or bars on a graph automatically navigates the user back to the Transactions ledger, pre-filtered to that specific category or timeframe.

### Input Forms & Database Submissions
- **Layout Architecture Submission**: Clicking "Save Layout" serializes the entire nested structure of Sections and their active Widgets. This complex array is submitted to the backend to ensure the user's custom analytics dashboard is perfectly restored on their next login.

---

## 5. Goals (`Goals.tsx`)

### Screen Purpose & Feature Overview
The Goals screen visualizes the user's journey towards specific savings targets (e.g., "New Car", "Emergency Fund"). It gamifies saving money by representing goals as dynamic progress bars with predictive analytics, encouraging users to continuously contribute funds and track their required monthly pacing to hit deadlines.

### Complete Visual Interface Map
- **Header & Creation**: Title area with a primary "Create New Goal" action button.
- **Goal Cards Grid**: A masonry or grid layout of active savings targets.
- **Card Headers**: Displays the custom Goal Icon, Name, Deadline Date, and priority badges (High/Medium/Low). A "Household" badge appears if the goal is shared.
- **Progress Visuals**: A bold readout of the current saved balance versus the target amount, accompanied by a thick, color-customized progress bar.
- **Analytics Snapshot**: Two small metric blocks at the bottom of the card displaying "Required Monthly Savings" and the system's "Prediction" on whether the goal will be hit on time.
- **Status Indicator**: A pill badge confirming if the goal is "On Track", "At Risk", or "Achieved".
- **Action Footer**: Buttons to "Contribute" funds (Right Arrow) or "Withdraw" funds (Left Arrow).
- **Empty State**: A placeholder view with a target icon encouraging the user to set their first savings target.

### Every Single User Interaction & Touchpoint
- **Contribute Action**: Clicking the "Contribute" button opens a modal overlay focused on depositing money from an active wallet into the hidden goal reserve.
- **Withdraw Action**: Clicking the left-arrow button opens a similar modal reversed for pulling funds out of the goal and back into a liquid wallet.
- **Card Detail Drill-down**: Clicking the background of a goal card opens a massive detailed history modal tracking every past contribution.
- **Quick Hover Actions**: Hovering over the card reveals an edit pencil and a destructive trash can icon.
- **Automated Achievement**: The system automatically detects when a balance hits the target, triggering an on-screen celebratory toast and turning the progress bar Emerald green.

### Input Forms & Database Submissions
- **Contribution Submission**: Submitting a transfer amount in the Contribute modal deducts the value from the selected source wallet and adds it to the goal balance, logging a "Transfer" transaction in the database.
- **Goal Deletion with Funds**: If a user tries to delete a goal that still has money inside it, the deletion modal forces them to select a "Return Wallet". Submitting this form safely transfers the trapped funds back to a liquid account before destroying the goal record.

---

## 6. Wallets (`Wallets.tsx`)

### Screen Purpose & Feature Overview
The Wallets page acts as the structural foundation of the user's portfolio. It manages all liquid accounts, including cash pools, bank accounts, and credit cards. Users can view precise balances, track active participants (in households), and archive old accounts without losing historical data.

### Complete Visual Interface Map
- **Header & Add Button**: Title area with a "New Wallet" creation button.
- **Active Wallets Grid**: A collection of visually striking, glossy, gradient-filled cards representing active accounts.
- **Wallet Readouts**: Each card displays a recognizable icon, the wallet name, the massive typography of the current balance, and its structural type (Cash/Bank).
- **Household Avatars**: On shared wallets, tiny overlapping avatars show exactly which household members have access to this fund.
- **Create New Placeholder**: A dashed-border card acting as a massive secondary button to add a new account.
- **Archived Wallets Section**: A visually muted, semi-transparent list at the very bottom of the screen containing deactivated accounts.

### Every Single User Interaction & Touchpoint
- **Wallet Card Click**: Tapping a wallet card opens a detailed slide-out or modal summarizing its specific inflow/outflow transaction history.
- **Hover Quick Actions**: Hovering over an active wallet card reveals an Edit pencil and an Archive/Delete trash can.
- **Archived Interaction**: Hovering over an archived wallet reveals a "Restore" button (curved arrow) to reactivate it, alongside a permanent delete button.
- **Card Animations**: The glossy gradient cards slightly lift and scale up smoothly when hovered or tapped.

### Input Forms & Database Submissions
- **Wallet Creation**: Forms capture the Wallet Name, Type classification, Initial Starting Balance, and aesthetic Color/Icon. Submitting this creates a master wallet node in the database.
- **Archive Action**: Clicking Archive flags the wallet in the database as inactive. It hides the wallet from all dropdown menus across the app while preserving its historical transaction links.
- **Delete Action**: Clicking Delete opens a modal prompting to move transactions, archive, or permanently delete the wallet. If the wallet is linked to active Auto-Pay subscriptions, the deletion is blocked until a fallback wallet is chosen to migrate the subscriptions.
- **Restore Action**: Clicking Restore toggles the archive flag back, instantly dropping the wallet into the active grid and making it available for new transactions.
## 7. Categories
**1. Screen Purpose & Feature Overview**  
The Categories screen allows users to customize their budgeting taxonomy. It provides a visual interface to manage primary categories and their nested subcategories, empowering users to track expenses and income exactly how they want without being locked into default lists.

**2. Complete Visual Interface Map**  
- Header with "Categories" title and description.
- Action bar featuring an "Add Primary Category" button.
- Draggable list of existing categories with their assigned colors and icons.
- Subcategory lists nested seamlessly under each primary category.
- Filtering or implicit division between Income, Expense, and Transfer categories.

**3. Every Single User Interaction & Touchpoint**  
- Users can click "Add Primary Category" to open a creation modal.
- Users can drag and drop categories using the drag handles to change their display order.
- Users can click the edit icon on any category to change its name, icon, or color.
- Users can click the delete icon to remove a category (prompting a confirmation if transactions or budgets are linked, warning that linked budgets will be cascade deleted).
- Users can add subcategories directly under a specific primary category for more granular tracking.

**4. Input Forms & Database Submissions**  
- The add/edit category modal asks for Name, Type (Income/Expense), Icon selection, and Color selection.
- Submissions trigger updates to the user's customized categories list in the database, syncing across all their devices.

---

## 8. Household Settings
**1. Screen Purpose & Feature Overview**  
The Household Settings screen serves as the command center for collaborative financial workspaces. It allows the creator to manage the workspace's metadata, invite new members, handle access control, and manage the life cycle of the shared budget.

**2. Complete Visual Interface Map**  
- Header indicating the current active household workspace.
- "Household Profile" card displaying the workspace name and base currency.
- "Member Management Panel" showing a list of current members and their assigned roles (Admin, Member).
- "Danger Zone" card for destructive actions.

**3. Every Single User Interaction & Touchpoint**  
- Users can edit the household name directly via the profile card.
- Admins can generate a shareable invite link or invite members by email in the Member Management Panel.
- Admins can change a member's role or remove a member entirely from the workspace.
- Users can leave a household voluntarily if they are not the sole owner.
- The owner can delete the entire household workspace from the Danger Zone.

**4. Input Forms & Database Submissions**  
- Renaming the household updates the workspace metadata document.
- Inviting members generates a secure token or sends an email, creating records in the invites collection.
- Changing roles or removing members updates the members array in the core database.

---

## 9. Households (Workspace Switcher)
**1. Screen Purpose & Feature Overview**  
The Households screen allows users to switch between different financial workspaces they own or belong to. It provides a clean overview of all collaborative environments and manages pending invitations from other users.

**2. Complete Visual Interface Map**  
- "Your Workspaces" list showing all active households the user is a part of.
- "Pending Invitations" section displaying incoming invites.
- "Create New Workspace" prominent action button to start a fresh collaborative budget.

**3. Every Single User Interaction & Touchpoint**  
- Users can click on any workspace card to instantly make it their active household.
- Users can accept or decline pending invitations.
- Users can click "Create New Workspace" to launch the creation wizard.

**4. Input Forms & Database Submissions**  
- Creating a new workspace prompts for a Household Name and Default Currency, generating a new, isolated database workspace entity.
- Accepting an invite adds the user to the target workspace's member list and grants them access to its ledgers.

---

## 10. Subscriptions
**1. Screen Purpose & Feature Overview**  
The Subscriptions screen helps users track recurring bills, SaaS tools, rent, and regular payments. It acts as a reminder system to prevent accidental renewals and provides a clear picture of fixed monthly overhead.

**2. Complete Visual Interface Map**  
- "Active Subscriptions" summary cards showing total monthly and yearly run rates.
- List of recurring services organized chronologically by next payment date.
- "Add Subscription" action button.
- Status badges showing active, paused, or cancelled states for each service.

**3. Every Single User Interaction & Touchpoint**  
- Users can click "Add Subscription" to log a new recurring expense.
- Users can mark a subscription payment as "Paid" for the current cycle with a single click.
- Users can pause or cancel a subscription to stop future reminders without deleting the history.
- Users can edit subscription details like amount, billing cycle, and assigned wallet.

**4. Input Forms & Database Submissions**  
- The subscription form captures Name, Amount, Billing Cycle (Monthly/Yearly), Next Payment Date, Category, and Wallet.
- Confirming a payment generates a standard transaction in the main ledger automatically linked to this subscription record.

---

## 11. Reports
**1. Screen Purpose & Feature Overview**  
The Reports screen is the advanced analytics engine of Budgeity. It provides deep, printable insights into cash flow, category breakdowns, and overall financial performance over custom date ranges, ideal for end-of-month reviews or tax preparation.

**2. Complete Visual Interface Map**  
- Tab navigation for different report types (Performance, Cash Flow, Categories).
- Global date range selectors and wallet filters.
- Detailed charts, summary tables, and KPI cards specific to the selected reporting tab.
- "Export to PDF" and "Print" action buttons.

**3. Every Single User Interaction & Touchpoint**  
- Users can switch between tabs to change the data visualization perspective.
- Users can apply specific date filters (e.g., "Last 30 Days", "Year to Date") to instantly recalculate metrics.
- Users can filter the entire report to reflect only specific wallets.
- Users can trigger the PDF generation to download a beautifully formatted, shareable report.

**4. Input Forms & Database Submissions**  
- Filter selections immediately trigger complex client-side recalculations; no direct database submissions are made from this read-only screen.

---

## 12. Import & Export
**1. Screen Purpose & Feature Overview**  
The Import & Export screen provides complete data portability. It allows users to migrate existing ledger data into Budgeity from other apps or download their current cash logs into standard spreadsheet or document formats for external accounting.

**2. Complete Visual Interface Map**  
- "Import Wizard" box guiding users through uploading external data files.
- "Export Transactions" configuration box with intuitive date, wallet, and type filters.
- Format selection action buttons: PDF, Excel, and CSV.

**3. Every Single User Interaction & Touchpoint**  
- Users can follow the embedded Import Wizard to map and upload external data files securely.
- Users can configure their export by selecting date ranges, specific wallets, or transaction types.
- Users click on PDF, Excel, or CSV buttons to instantly compile and download their data.

**4. Input Forms & Database Submissions**  
- The export filters construct a query to bundle data but do not alter the database.
- The Import Wizard submits batched transaction records to the database upon completion.

---

## 13. Settings
**1. Screen Purpose & Feature Overview**  
The Settings screen lets users customize their personal app experience. It covers aesthetic preferences, localization, default behaviors, and local security measures to make the app feel truly tailored to them.

**2. Complete Visual Interface Map**  
- "App Tour" restart section for onboarding.
- "Preferences" panel including Dark Mode toggle, Accent Theme colors, Hide Balances toggle, Currency selector, Number Format, and Language.
- "App Lock Settings" panel for configuring PIN or Biometric security.
- "Danger Zone" block for resetting app data.

**3. Every Single User Interaction & Touchpoint**  
- Users can toggle Dark Mode or choose an accent color, immediately updating the entire UI.
- Users can toggle "Hide Balances" to obscure sensitive amounts globally across the app.
- Users can change their base currency or number formatting (e.g., International vs. Indian numbering styles).
- Users can configure an App Lock for additional device-level security.
- Users can restart the onboarding tour.
- Users can initiate a complete data reset from the Danger Zone to start fresh.

**4. Input Forms & Database Submissions**  
- Most settings are saved to local storage or the user's profile document. A Data Reset permanently clears the user's transaction and category data from the cloud.

---

## 14. Account Info
**1. Screen Purpose & Feature Overview**  
The Account Info screen manages the user's public identity and authentication credentials, ensuring their profile is up to date and their login methods remain secure.

**2. Complete Visual Interface Map**  
- "Profile" card showing Avatar, Display Name, Email, and Password status.
- "Sign-in Provider" card displaying the connected auth method (Google, GitHub, Email).
- "Data Security" info section.
- "Danger Zone" for permanent account deletion.

**3. Every Single User Interaction & Touchpoint**  
- Users can click their avatar to upload a new profile picture or crop an existing one.
- Users can edit their display name.
- Users on email/password authentication can safely change their email or password.
- Users can initiate permanent account deletion.

**4. Input Forms & Database Submissions**  
- Modals for Name, Email, and Password changes securely update the Firebase Authentication profile.
- Avatar updates upload an image string/file to the backend storage.

---

## 15. Auth (Login & Signup)
**1. Screen Purpose & Feature Overview**  
The Authentication screen is the secure entry point to Budgeity, handling onboarding, login, and password resets with a visually rich, engaging layout designed to build trust.

**2. Complete Visual Interface Map**  
- Split-screen layout (on desktop) with branding graphics on one side and the auth form on the other.
- Form fields for Email, Password, and Name (during signup).
- Social login buttons (Google, GitHub, Facebook) for rapid entry.
- Magic Link toggle for passwordless access.

**3. Every Single User Interaction & Touchpoint**  
- Users can smoothly toggle between "Sign In", "Sign Up", and "Forgot Password" modes.
- Users can input credentials and toggle password visibility.
- Users can select "Keep me signed in" or opt to use a Magic Link.
- Users can click social provider buttons for single sign-on.
- Users can toggle Dark/Light mode using the top corner button.

**4. Input Forms & Database Submissions**  
- Submitting the form securely authenticates the user via Firebase and establishes a live session.

---

## 16. Shopping List
**1. Screen Purpose & Feature Overview**  
The Shopping List screen acts as a dedicated planner for upcoming purchases. It allows users to estimate costs, prioritize items, and quickly convert them into actual transactions once bought, preventing budget overruns at the store.

**2. Complete Visual Interface Map**  
- Action bar with "Add Item", "Copy", and "Share" buttons.
- "Active Items" list displaying planned purchases with estimated amounts, assigned categories, and priority badges.
- "Purchased History" section (collapsible) to review past lists.

**3. Every Single User Interaction & Touchpoint**  
- Users can click "Add Item" to draft a new purchase.
- Users can click the checkmark on an item to mark it as bought, which opens a quick purchase confirmation modal.
- Users can revert a partially or fully bought item if they made a mistake.
- Users can delete items from the list entirely.
- Users can share or copy the list to their clipboard to send to family members.

**4. Input Forms & Database Submissions**  
- The Add Item modal captures Name, Estimated Amount, Category, Quantity, and Priority.
- Marking an item as bought generates a finalized transaction in the main ledger and updates the item's status.

---

## 17. Landing Page
**1. Screen Purpose & Feature Overview**  
The Landing Page is the public face of Budgeity, designed to showcase features, build trust, and convert visitors into active users with a high-end, animated presentation.

**2. Complete Visual Interface Map**  
- Hero Section with dynamic typography and 3D phone mockups.
- Features Grid highlighting core capabilities (Wallets, Analytics, Cloud Sync).
- "Why Budgeity?" section emphasizing privacy and global support.
- "A look inside" screenshot carousel.
- "New Feature" showcase highlighting Smart Transactions.
- Final Call to Action (CTA) block.

**3. Every Single User Interaction & Touchpoint**  
- Visitors can click "Get Started Free" or "Sign Up" to navigate directly to the Auth screen.
- Visitors can click "Login" to access an existing account.
- Visitors can toggle the Dark/Light theme of the landing page to preview aesthetics.

**4. Input Forms & Database Submissions**  
- No database submissions occur here; it functions purely as a navigational and marketing gateway.

---

## 18. Legal & Admin Views (Privacy, Terms, Feedback, Referrals)
**1. Screen Purpose & Feature Overview**  
This collection of screens handles the administrative and legal aspects of Budgeity. Privacy and Terms provide necessary legal transparency. Feedback and Referrals provide platform administrators with tools to monitor app health and growth.

**2. Complete Visual Interface Map**  
- **Privacy & Terms:** Clean, text-heavy layouts optimized for readability with clear headings.
- **Admin Feedback:** Filterable list of user feedback cards showing type (Bug, Feature), message, rating, and resolution status.
- **Admin Referrals:** KPI metrics dashboard (Total Signups, Top Channel), dynamic breakdown bar, and a searchable list of registered users and their acquisition source.

**3. Every Single User Interaction & Touchpoint**  
- **Users:** Can scroll through legal documents and navigate back to the app.
- **Admins:** Can filter feedback by type, mark feedback as resolved, or delete it entirely.
- **Admins:** Can search referrals by name or email, filter by acquisition channel, and delete spam records.

**4. Input Forms & Database Submissions**  
- **Legal:** Read-only screens with no database interaction.
- **Admin:** Status changes and deletions directly modify the respective admin collections in the database.
