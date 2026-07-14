# Budgeity Technical Manual

> [!NOTE]
> **Overview**
> This masterclass technical documentation manual details the granular specifications of every React component, hook, context, and page within the Budgeity workspace. It documents the architecture, local/global state, user interactions, database integrations, and typing schemas used.

## Table of Contents

- [**`pages/`**](#directory-pages)
- [**`components/`**](#directory-components)
- [**`hooks/`**](#directory-hooks)
- [**`context/`**](#directory-context)

---

## Directory: `pages/`

> [!TIP]
> Contains 23 file(s).

### `AccountInfo.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/AccountInfo.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `showChangePassword`, `showChangeEmail`, `showEditName`, `showDeleteAccount`, `showFinalStepModal`, `isChangePhotoOpen`, `showFullPhoto`, `cropImageSrc`
- **Custom/Other Hooks**: `useTranslation`, `useAuth`, `useData`, `useToast`, `useAvatar`

#### 3. User Interactions & Methods
- **Event Listeners**: `onEditClick`, `onClick`, `onClose`, `onConfirm`, `onText`, `onFileSelected`, `onUseGooglePhoto`, `onRemovePhoto`, `onViewPhoto`, `onSave`
- **Handler Methods**: `handleDeleteAccount`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `signIn`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `AdminFeedback.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/AdminFeedback.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `feedback`, `loading`, `filter`, `deleteId`
- **Custom/Other Hooks**: `useAuth`, `useData`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onConfirm`
- **Handler Methods**: `handleStatusChange`, `handleDelete`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `query`, `orderBy`, `getDocs`, `limit`, `doc`, `updateDoc`, `deleteDoc`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `getDocs`, `updateDoc`, `deleteDoc`, `doc`, `collection`, `query`, `orderBy`, `limit`

#### 5. Types & Interfaces
- **Local Interfaces**: `FirestoreTimestamp`, `FeedbackItem`

---

### `AdminReferrals.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/AdminReferrals.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `referrals`, `loading`, `searchTerm`, `filterSource`, `deleteId`
- **Custom/Other Hooks**: `useAuth`, `useData`, `useToast`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onClose`, `onConfirm`
- **Handler Methods**: `handleDelete`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `query`, `orderBy`, `getDocs`, `limit`, `doc`, `deleteDoc`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `getDocs`, `deleteDoc`, `doc`, `collection`, `query`, `orderBy`, `limit`

#### 5. Types & Interfaces
- **Local Interfaces**: `FirestoreTimestamp`, `ReferralItem`
- **Local Types**: `ChannelStyle`

---

### `Analytics.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Analytics.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isEditing`, `localWidgets`, `localSections`, `timeRange`, `customStartDate`, `customEndDate`, `walletFilter`, `memberFilter`, `selectedCategory`, `activeId`, `overId`
- **Custom/Other Hooks**: `useData`, `useSensor`, `useSensors`, `useSortable`, `useNavigate`, `useTranslation`, `useHousehold`

#### 3. User Interactions & Methods
- **Event Listeners**: `onPointerDown`, `onClick`, `onChange`, `onCategorySelect`, `onChangeTimeRange`, `onChangeCustomStartDate`, `onChangeCustomEndDate`, `onDetection`, `onDragStart`, `onDragOver`, `onDragEnd`, `onRename`, `onDelete`, `onRemoveWidget`, `onRemove`
- **Handler Methods**: `handleDrillDown`, `handleSave`, `handleReset`, `handleToggle`, `handleEnableWidget`, `handleRenameSection`, `handleDeleteSection`, `handleAddSection`, `handleDragStart`, `handleDragOver`, `handleDragEnd`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `AnalyticsWidgetConfig`, `AnalyticsSection`, `TimeRange`
- **Local Interfaces**: `SortableAnalyticsRowProps`, `SortableSectionCardProps`

---

### `Auth.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Auth.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `mode`, `name`, `email`, `password`, `confirmPassword`, `isLoading`, `successMsg`, `rememberMe`, `isPasswordless`, `showPassword`, `showConfirmPassword`, `fieldErrors`
- **Custom/Other Hooks**: `useNavigate`, `useSearchParams`, `useAuth`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onSubmit`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `signIn`

#### 5. Types & Interfaces
- **Local Types**: `AuthMode`

---

### `AuthAction.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/AuthAction.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `password`, `confirmPassword`, `showPassword`, `showConfirmPassword`, `fieldErrors`, `isLoading`, `isVerifying`, `verifiedEmail`, `error`, `successMsg`, `actionComplete`, `passwordlessEmail`
- **Custom/Other Hooks**: `useSearchParams`, `useNavigate`, `useAuth`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onSubmit`, `onChange`, `onClick`
- **Handler Methods**: `handleResetSubmit`, `handlePasswordlessSubmit`

#### 4. Database & Backend Integration Layer
- **Local Firebase Utils**: `auth`
- **Firestore/Auth Operations**: `signIn`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Budgets.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Budgets.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isModalOpen`, `editingBudget`, `budgetToDelete`, `selectedBudget`
- **Custom/Other Hooks**: `useTranslation`, `useSearchParams`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onEdit`, `onDelete`, `onConfirm`
- **Handler Methods**: `handleDeleteBudget`, `handleEditBudget`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `limit`

#### 5. Types & Interfaces
- **Imported Schemas**: `Budget`

---

### `Categories.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Categories.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isModalOpen`, `editingCategory`, `activeTab`, `categoryToDelete`, `showResetConfirm`, `expandedCategories`, `isSubModalOpen`, `subCategoryEditing`
- **Component Variables**: `linkedBudgetsCount`
- **Custom/Other Hooks**: `useTranslation`, `useSearchParams`, `useData`, `useDragControls`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onReorder`, `onToggleExpand`, `onEdit`, `onDelete`, `onManageSubCategories`, `onClose`, `onConfirm`, `onPointerDown`
- **Handler Methods**: `handleEdit`, `handleReorder`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `where`

#### 5. Types & Interfaces
- **Imported Schemas**: `Category`

---

### `Dashboard.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Dashboard.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `showLockResetAlert`, `isEditing`, `localWidgets`, `timeRange`, `customStartDate`, `customEndDate`, `activeId`
- **Custom/Other Hooks**: `useData`, `useSensor`, `useSensors`, `useSortable`, `useNavigate`, `useLocation`, `useTranslation`, `useHousehold`

#### 3. User Interactions & Methods
- **Event Listeners**: `onPointerDown`, `onClick`, `onChangeTimeRange`, `onChangeCustomStartDate`, `onChangeCustomEndDate`, `onDetection`, `onDragStart`, `onDragEnd`, `onRemove`
- **Handler Methods**: `handleSave`, `handleToggleWidget`, `handleReset`, `handleDragStart`, `handleDragEnd`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Imported Schemas**: `DashboardWidgetConfig`, `TimeRange`
- **Local Interfaces**: `SortableWidgetProps`
- **Local Types**: `WidgetProps`

---

### `Goals.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Goals.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isModalOpen`, `isTransferModalOpen`, `selectedGoalId`, `editingGoal`, `goalToDelete`, `deleteMode`, `returnWalletId`, `transferAmount`, `sourceWalletId`, `error`, `transferMode`
- **Custom/Other Hooks**: `useTranslation`, `useSearchParams`, `useData`, `useHousehold`, `useAuth`, `useToast`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onSubmit`, `onChange`, `onConfirm`
- **Handler Methods**: `handleSaveGoal`, `handleContribute`, `handleWithdraw`, `handleDeleteGoal`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Goal`, `Transaction`, `Wallet`

---

### `HouseholdSettings.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/HouseholdSettings.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `editingName`, `nameInput`, `showDeleteConfirm`, `showLeaveConfirm`, `showIconPicker`, `activeTab`
- **Custom/Other Hooks**: `useTranslation`, `useHousehold`, `useAuth`, `usePermissions`, `useNavigate`, `useEscapeKey`, `useClickOutside`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onKeyDown`, `onSelect`, `onClose`, `onConfirm`
- **Handler Methods**: `handleSaveName`, `handleIconChange`, `handleDelete`, `handleLeave`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Households.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Households.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useHousehold`, `useAuth`, `useNavigate`, `useSearchParams`, `useToast`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`
- **Handler Methods**: `handleSwitch`, `handleManage`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `ImportExport.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/ImportExport.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `walletFilter`, `typeFilter`, `dateFrom`, `dateTo`
- **Custom/Other Hooks**: `useTranslation`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `LandingPage.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/LandingPage.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useNavigate`, `useAuth`, `useData`, `useScroll`, `useTransform`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `where`, `limit`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Logout.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Logout.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useNavigate`, `useAuth`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `PrivacyPolicy.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/PrivacyPolicy.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `where`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Reports.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Reports.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `selectedYear`, `selectedMonth`, `walletFilter`, `activeTab`, `isGeneratingPdf`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useAuth`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onPrev`, `onNext`
- **Handler Methods**: `handlePrevMonth`, `handleNextMonth`, `handleGeneratePdf`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `query`

#### 5. Types & Interfaces
- **Local Types**: `TabId`

---

### `Settings.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Settings.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `confirmResetData`, `showAddWallet`, `isLoadingLocation`
- **Custom/Other Hooks**: `useData`, `useAuth`, `useToast`, `useTour`, `useTranslation`, `useLocation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onAddNew`, `onClose`, `onImportRequested`, `onConfirm`
- **Handler Methods**: `handleResetData`, `handleUseLocation`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `ShoppingList.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/ShoppingList.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isAddModalOpen`, `editingItem`, `buyingItem`, `revertItem`, `showPurchased`
- **Custom/Other Hooks**: `useTranslation`, `useSearchParams`, `useData`, `useToast`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onSave`, `onConfirm`
- **Handler Methods**: `handleSaveItem`, `handleBuyConfirm`, `handleRevertConfirm`, `handleShare`, `handleCopy`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `ShoppingItem`

---

### `Subscriptions.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Subscriptions.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isModalOpen`, `editingSub`, `subToDelete`, `pendingHistoryUpdate`, `showAddWallet`, `showAddCategory`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useSearchParams`, `useToast`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onSubmit`, `onAddWalletRequested`, `onAddCategoryRequested`, `onConfirm`, `onConfirmSecondary`

#### 4. Database & Backend Integration Layer
- **Services**: `calculateNextDueDate`

#### 5. Types & Interfaces
- **Imported Schemas**: `RecurringTransaction`, `TransactionType`

---

### `TermsOfService.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/TermsOfService.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `where`, `limit`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Transactions.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Transactions.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `selectedIds`, `lastSelectedId`, `showFilters`, `editingTx`, `isAddModalOpen`, `viewingTx`, `showDeleteConfirm`, `showBulkDeleteConfirm`, `showBulkEditModal`, `search`, `typeFilter`, `walletFilter`, `categoryFilter`, `dateFrom`, `dateTo`, `minAmount`, `maxAmount`, `isRangeManual`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useHousehold`, `useSearchParams`, `useEvent`, `useDown`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`, `onClose`, `onMouseDown`, `onEdit`, `onToEdit`, `onConfirm`, `onSuccess`
- **Handler Methods**: `handleKeyDown`, `handleDeleteAll`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`

---

### `Wallets.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `pages/Wallets.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isModalOpen`, `walletToDelete`, `walletToEdit`, `selectedWalletId`, `isImportOpen`, `targetWalletForImport`, `showAnalytics`, `mode`, `name`, `type`, `initialBalance`, `color`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useHousehold`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onImportRequested`
- **Handler Methods**: `handleSubmit`, `handleImportExisting`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Wallet`, `WalletType`

---

## Directory: `components/`

> [!TIP]
> Contains 93 file(s).

### `ActivityLogViewer.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ActivityLogViewer.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `logs`, `loading`, `lastDoc`, `hasMore`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `query`, `orderBy`, `limit`, `getDocs`, `startAfter`, `DocumentSnapshot`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `getDocs`, `doc`, `collection`, `query`, `orderBy`, `limit`

#### 5. Types & Interfaces
- **Imported Schemas**: `ActivityLog`
- **Local Interfaces**: `ActivityLogViewerProps`

---

### `AddTransactionModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/AddTransactionModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `type`, `amountExpr`, `amountValue`, `date`, `note`, `fromWallet`, `toWallet`, `categoryId`, `subCategoryId`, `spendingNature`, `error`, `confirmDelete`, `confirmSavingsSpend`, `pendingTx`, `showAddWallet`, `showAddCategory`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onKeyDown`, `onInput`, `onDelete`, `onClear`, `onAddNew`, `onClose`, `onConfirm`
- **Handler Methods**: `handlePadInput`, `handlePadDelete`, `handlePadClear`, `handlePadNext`, `handleNext`, `handleBack`, `handleFinish`, `handleDelete`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `query`

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `TransactionType`, `SpendingNature`
- **Local Interfaces**: `Props`

---

### `AvatarCropModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/AvatarCropModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `crop`, `zoom`, `rotation`, `croppedAreaPixels`, `saving`
- **Custom/Other Hooks**: `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onCropChange`, `onZoomChange`, `onRotationChange`, `onCropComplete`, `onChange`
- **Handler Methods**: `handleSave`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `AvatarCropModalProps`

---

### `BudgetDetailsModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/BudgetDetailsModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`, `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Budget`
- **Local Interfaces**: `Props`

---

### `BudgetModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/BudgetModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `name`, `amount`, `categoryId`, `subCategoryId`, `walletId`, `period`, `color`, `customStartDate`, `customEndDate`, `showAddWallet`, `showAddCategory`, `error`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`, `onAddNew`, `onSubmit`, `onClose`
- **Handler Methods**: `handleNext`, `handleBack`, `handleSubmit`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `limit`

#### 5. Types & Interfaces
- **Imported Schemas**: `Budget`
- **Local Interfaces**: `Props`

---

### `BulkEditModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/BulkEditModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `categoryId`, `walletId`, `isSaving`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleSave`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `CategoryModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/CategoryModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `name`, `type`, `color`, `selectedIcon`, `subCategories`, `newSubCatName`, `error`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`, `onKeyDown`, `onSelect`, `onSubmit`
- **Handler Methods**: `handleNext`, `handleBack`, `handleSubmit`, `handleAddSubCat`, `handleDeleteSubCat`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Category`, `SubCategory`
- **Local Interfaces**: `Props`

---

### `ChangeEmailModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ChangeEmailModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `newEmail`, `isLoading`, `error`, `sent`
- **Custom/Other Hooks**: `useAuth`, `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onSubmit`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `ChangePasswordModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ChangePasswordModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `newPassword`, `confirmPassword`, `showNewPassword`, `showConfirmPassword`, `isLoading`, `error`, `success`
- **Custom/Other Hooks**: `useAuth`, `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onSubmit`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `ChangePhotoModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ChangePhotoModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleFileChange`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `ChangePhotoModalProps`

---

### `ConfirmModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ConfirmModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleKeyDown`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `ConfirmationModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ConfirmationModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `CustomCheckbox.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/CustomCheckbox.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `CustomCheckboxProps`

---

### `CustomDatePicker.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/CustomDatePicker.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isOpen`, `viewMode`, `coords`, `viewDate`
- **Custom/Other Hooks**: `useEscapeKey`, `useClickOutside`, `useDown`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onMouseDown`
- **Handler Methods**: `handleResize`, `handleDayClick`, `handleMonthClick`, `handleYearClick`, `handleTodayClick`, `handleShortcutClick`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `CustomNumberPad.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/CustomNumberPad.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`
- **Handler Methods**: `handleButtonClick`, `handleSuffixClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `CustomNumberPadProps`

---

### `CustomSelect.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/CustomSelect.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isOpen`, `search`
- **Custom/Other Hooks**: `useEscapeKey`, `useClickOutside`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `SelectOption`, `CustomSelectProps`

---

### `EditNameModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/EditNameModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `name`, `isLoading`, `error`, `success`
- **Custom/Other Hooks**: `useAuth`, `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onSubmit`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `FeedbackModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/FeedbackModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `type`, `message`, `rating`, `isSubmitting`, `error`
- **Custom/Other Hooks**: `useAuth`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onSubmit`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `addDoc`, `serverTimestamp`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `addDoc`, `collection`

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `FullPhotoViewModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/FullPhotoViewModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `FullPhotoViewModalProps`

---

### `GoalDetailsModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/GoalDetailsModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `GoalDetailsModalProps`

---

### `GoalModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/GoalModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `name`, `targetAmount`, `deadline`, `color`, `icon`, `priority`, `error`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`, `onSelect`, `onSubmit`
- **Handler Methods**: `handleNext`, `handleBack`, `handleSaveGoal`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `GoalModalProps`

---

### `HouseholdModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/HouseholdModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `name`, `icon`, `isCreating`, `error`
- **Custom/Other Hooks**: `useHousehold`, `useToast`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onKeyDown`, `onSelect`
- **Handler Methods**: `handleCreate`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `HouseholdModalProps`

---

### `IconPicker.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/IconPicker.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `search`
- **Custom/Other Hooks**: `useVirtualizer`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `IconPickerProps`

---

### `ImportWizard.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ImportWizard.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `rawData`, `headers`, `mapping`, `previewData`, `walletsToCreate`, `categoriesToCreate`, `fileName`
- **Custom/Other Hooks**: `useData`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleFileUpload`, `handleMappingChange`, `handleDownloadTemplate`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `Wallet`, `Category`
- **Local Interfaces**: `Props`

---

### `InviteFriendsModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/InviteFriendsModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `copied`
- **Custom/Other Hooks**: `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`
- **Handler Methods**: `handleCopyLink`, `handleNativeShare`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `InviteFriendsModalProps`

---

### `Layout.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/Layout.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isMobileNavSheetOpen`, `isTxModalOpen`, `txModalDefaultType`, `sidebarCollapsedPref`, `isDesktop`, `expandedSections`, `searchQuery`, `isInviteModalOpen`, `isFeedbackModalOpen`, `isHouseholdModalOpen`, `isWorkspaceSwitcherOpen`, `showInviteBanner`, `isChangePhotoOpen`, `showFullPhoto`, `cropImageSrc`, `deferredPrompt`
- **Custom/Other Hooks**: `useLocation`, `useNavigate`, `useSearchParams`, `useData`, `useAuth`, `useHousehold`, `useToast`, `useAppLock`, `useTranslation`, `useEscapeKey`, `useClickOutside`, `useAvatar`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onEditPhotoClick`, `onViewPhotoClick`, `onAddClick`, `onInviteClick`, `onFeedbackClick`, `onToggleBalances`, `onClose`, `onFileSelected`, `onUseGooglePhoto`, `onRemovePhoto`, `onViewPhoto`, `onSave`
- **Handler Methods**: `handleResize`, `handleBeforeInstallPrompt`, `handleInstallClick`, `handleInvite`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `SidebarItemProps`, `LayoutNavItem`, `LayoutNavSection`, `LayoutProps`

---

### `MemberManagementPanel.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/MemberManagementPanel.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `showInviteForm`, `inviteEmail`, `inviteRole`, `isSending`, `openMenuId`
- **Custom/Other Hooks**: `useHousehold`, `usePermissions`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onKeyDown`, `onError`
- **Handler Methods**: `handleInvite`, `handleRoleChange`, `handleRemove`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Household`, `HouseholdRole`
- **Local Interfaces**: `MemberManagementPanelProps`

---

### `MultiRangeSlider.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/MultiRangeSlider.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `minVal`, `maxVal`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `MultiRangeSliderProps`

---

### `OnboardingWizard.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/OnboardingWizard.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `pendingAvatarBase64`, `step`, `direction`, `isSubmitting`, `showPinSetup`, `pinConfigured`, `cropImageSrc`, `showFireworks`, `isLoadingLocation`, `otherReferralText`, `wizard`, `dots`
- **Custom/Other Hooks**: `useData`, `useAuth`, `useHousehold`, `useAppLock`, `useAvatar`, `useToast`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onChange`, `onClick`, `onClose`, `onSave`
- **Handler Methods**: `handleResize`, `handleUseLocation`, `handleThemeToggle`, `handleFileChange`, `handlePinSetup`, `handleFinish`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `addDoc`, `serverTimestamp`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `addDoc`, `doc`, `collection`, `where`

#### 5. Types & Interfaces
- **Imported Schemas**: `PrimaryGoal`, `WalletType`
- **Local Interfaces**: `WalletEntry`, `WizardState`

---

### `PeriodPicker.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/PeriodPicker.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isOpen`
- **Custom/Other Hooks**: `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `TimeRange`
- **Local Interfaces**: `PeriodPickerProps`

---

### `ProfileDropdown.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ProfileDropdown.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isOpen`
- **Custom/Other Hooks**: `useNavigate`, `useAuth`, `useAvatar`, `useHousehold`, `useEscapeKey`, `useClickOutside`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onEditClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `ProfileDropdownProps`

---

### `PurchaseConfirmationModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/PurchaseConfirmationModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `finalAmount`, `walletId`, `date`, `quantity`
- **Custom/Other Hooks**: `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `query`

#### 5. Types & Interfaces
- **Imported Schemas**: `ShoppingItem`, `Wallet`
- **Local Interfaces**: `Props`

---

### `ShoppingItemModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ShoppingItemModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `name`, `amount`, `categoryId`, `subCategoryId`, `walletId`, `priority`, `quantity`, `error`
- **Custom/Other Hooks**: `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleSubmit`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `query`

#### 5. Types & Interfaces
- **Imported Schemas**: `ShoppingItem`, `Category`, `Wallet`
- **Local Interfaces**: `Props`

---

### `SkeletonLoader.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/SkeletonLoader.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `SkeletonProps`

---

### `StaggerAnimations.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/StaggerAnimations.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `StaggerContainerProps`, `StaggerItemProps`

---

### `SubCategoryModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/SubCategoryModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `subCategories`, `newSubCatName`, `editingId`, `editingName`, `error`, `subToDelete`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onKeyDown`, `onClose`, `onConfirm`
- **Handler Methods**: `handleAddSubCat`, `handleDeleteSubCat`, `handleSubmit`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Category`, `SubCategory`
- **Local Interfaces**: `Props`

---

### `SubscriptionModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/SubscriptionModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `type`, `amount`, `frequency`, `startDate`, `walletId`, `categoryId`, `name`, `note`, `subcategoryId`, `autoAdd`, `error`
- **Custom/Other Hooks**: `useTranslation`, `useEscapeKey`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onSubmit`
- **Handler Methods**: `handleNext`, `handleBack`, `handleSubmitForm`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `SubscriptionModalProps`

---

### `SystemStatus.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/SystemStatus.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `Toast.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/Toast.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `ToastProps`
- **Local Types**: `ToastType`

---

### `Tooltip.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/Tooltip.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `isVisible`
- **Custom/Other Hooks**: `useEnter`, `useLeave`

#### 3. User Interactions & Methods
- **Event Listeners**: `onMouseEnter`, `onMouseLeave`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `TransactionDetailsModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/TransactionDetailsModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `showDeleteConfirm`
- **Custom/Other Hooks**: `useData`, `useHousehold`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onError`, `onClose`, `onConfirm`
- **Handler Methods**: `handleDelete`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `TransactionFiltersModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/TransactionFiltersModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleKeyDown`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `TransactionFiltersModalProps`

---

### `WalletActionModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/WalletActionModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `action`, `targetWalletId`, `fallbackWalletId`
- **Component Variables**: `autoPaySubscriptions`, `hasAutoPay`
- **Custom/Other Hooks**: `useData`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`
- **Handler Methods**: `handleConfirm`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`
- **Local Types**: `ActionOption`

---

### `WalletAnalytics.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/WalletAnalytics.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `timeRange`
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onDuration`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `WalletDetailsModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/WalletDetailsModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useEscapeKey`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `WalletDetailsModalProps`

---

### `WalletModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/WalletModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `direction`, `mode`, `name`, `type`, `initialBalance`, `color`, `selectedIcon`, `error`
- **Custom/Other Hooks**: `useData`, `useToast`, `useEscapeKey`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onSelect`, `onSubmit`
- **Handler Methods**: `handleTypeChange`, `handleNext`, `handleBack`, `handleSubmit`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Wallet`, `WalletType`
- **Local Interfaces**: `Props`

---

### `AnalyticsWidgetSkeleton.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/AnalyticsWidgetSkeleton.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `BudgetCompliance.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/BudgetCompliance.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `limit`

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `CategoryDistribution.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/CategoryDistribution.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `CategoryTrend.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/CategoryTrend.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `DailyAverageSpend.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/DailyAverageSpend.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `ExpensesOverTime.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/ExpensesOverTime.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `FinancialHealthScore.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/FinancialHealthScore.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `animatedScore`
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `Props`

---

### `IncomeVsExpense.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/IncomeVsExpense.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onType`, `onSize`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `LargestExpense.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/LargestExpense.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `MustNeedWant.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/MustNeedWant.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `NetWorthTrend.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/NetWorthTrend.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `period`
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `NetWorthTrendProps`
- **Local Types**: `Period`

---

### `RecurringExpenses.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/RecurringExpenses.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `SavingsGoalsProgress.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SavingsGoalsProgress.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `SmallPurchaseLeak.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SmallPurchaseLeak.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SmartInsights.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SmartInsights.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SpendingByDay.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SpendingByDay.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SpendingHeatmap.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SpendingHeatmap.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `month`, `year`, `hoveredDay`
- **Custom/Other Hooks**: `useData`, `useEnter`, `useLeave`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onMouseEnter`, `onMouseLeave`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SpendingPersonality.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SpendingPersonality.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SubcategoryBreakdown.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SubcategoryBreakdown.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `SummaryCards.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/SummaryCards.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `Category`
- **Local Interfaces**: `Props`

---

### `TransactionFrequency.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/TransactionFrequency.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`
- **Local Interfaces**: `Props`

---

### `WalletDistribution.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/analytics/WalletDistribution.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `AppLockSettings.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/AppLockSettings.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `showPinSetup`, `showPatternSetup`, `pinIsChange`, `patternIsChange`
- **Custom/Other Hooks**: `useAppLock`, `useToast`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onChange`, `onClose`, `onSetup`
- **Handler Methods**: `handleMasterToggle`, `handlePinSetup`, `handlePatternSetup`, `handleBiometricSetup`, `handleRemoveMethod`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `AppLockSettingsProps`

---

### `PatternLock.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/PatternLock.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `selected`, `isDrawing`, `showError`
- **Custom/Other Hooks**: `useDown`, `useEvent`, `useMove`, `useUp`, `useLeave`

#### 3. User Interactions & Methods
- **Event Listeners**: `onMouseDown`, `onMouseMove`, `onMouseUp`, `onMouseLeave`, `onTouchStart`, `onTouchMove`, `onTouchEnd`, `onClick`
- **Handler Methods**: `handleStart`, `handleMove`, `handleEnd`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `PatternLockProps`

---

### `PatternSetupModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/PatternSetupModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `firstPattern`, `mismatchError`, `verifyError`, `isLoading`, `resetKey`
- **Custom/Other Hooks**: `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onComplete`
- **Handler Methods**: `handleVerifyPattern`, `handleFirstPattern`, `handleConfirmPattern`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `PatternSetupModalProps`

---

### `PinInput.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/PinInput.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `digits`, `shaking`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`
- **Handler Methods**: `handleDigit`, `handleDelete`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `PinInputProps`

---

### `PinSetupModal.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/PinSetupModal.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `step`, `firstPin`, `mismatchError`, `verifyError`, `isLoading`, `resetKey`
- **Custom/Other Hooks**: `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onComplete`
- **Handler Methods**: `handleVerifyPin`, `handleFirstPin`, `handleConfirmPin`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `PinSetupModalProps`

---

### `SecurityOverlay.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/applock/SecurityOverlay.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `activeTab`, `pinError`, `patternError`, `pinResetKey`, `patternResetKey`, `showForgotConfirm`, `isResetting`
- **Custom/Other Hooks**: `useAppLock`, `useAuth`, `useAvatar`, `useTranslation`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onComplete`
- **Handler Methods**: `handlePinComplete`, `handlePatternComplete`, `handleBiometricTap`, `handleForgotLock`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Types**: `UnlockTab`

---

### `ActiveGoalsWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/ActiveGoalsWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useNavigate`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `BalanceTrendWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/BalanceTrendWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onDuration`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `TimeRange`
- **Local Interfaces**: `BalanceTrendWidgetProps`

---

### `BudgetProgressWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/BudgetProgressWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useNavigate`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `IncomeExpenseWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/IncomeExpenseWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `TimeRange`
- **Local Interfaces**: `IncomeExpenseWidgetProps`

---

### `MonthlySpendingWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/MonthlySpendingWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `activeCategoryId`
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useNavigate`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onActive`, `onDuration`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `Category`, `TimeRange`
- **Local Interfaces**: `MonthlySpendingWidgetProps`

---

### `NetWorthWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/NetWorthWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useHousehold`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `TimeRange`
- **Local Interfaces**: `NetWorthWidgetProps`

---

### `PlannedSpendingWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/PlannedSpendingWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useNavigate`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `QuickActionsWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/QuickActionsWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useNavigate`, `useAppLock`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `RecentTransactionsWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/RecentTransactionsWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useNavigate`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `SnapshotWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/SnapshotWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `Transaction`, `TimeRange`, `Wallet`
- **Local Interfaces**: `SnapshotWidgetProps`

---

### `SpendingForecastWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/SpendingForecastWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useNavigate`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `limit`

#### 5. Types & Interfaces
- **Imported Schemas**: `TimeRange`
- **Local Interfaces**: `SpendingForecastWidgetProps`

---

### `UpcomingSubscriptionsWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/UpcomingSubscriptionsWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useTranslation`, `useData`, `useNavigate`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `WalletOverviewWidget.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/WalletOverviewWidget.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useData`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `WidgetSkeleton.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/dashboard/WidgetSkeleton.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `BottomNav.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/navigation/BottomNav.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useLocation`, `useMediaQuery`, `useTranslation`, `useData`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onClose`, `onInviteClick`, `onFeedbackClick`, `onToggleBalances`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `BottomNavProps`

---

### `NavMoreSheet.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/navigation/NavMoreSheet.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useLocation`, `useTranslation`, `useData`, `useHousehold`, `useMediaQuery`, `useToast`, `useEscapeKey`, `useClickOutside`, `useDragControls`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClick`, `onPointerDown`, `onChange`, `onClose`, `onReorder`, `onToggle`
- **Handler Methods**: `handleToggleCustomize`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `limit`

#### 5. Types & Interfaces
- **Local Interfaces**: `NavItem`, `ItemVariants`, `ReorderItemPinProps`, `NavMoreSheetProps`

---

### `FormError.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ui/FormError.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `FormErrorProps`

---

### `LogOutIconAnimated.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ui/LogOutIconAnimated.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `LogOutIconAnimatedProps`

---

### `UserAvatar.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `components/ui/UserAvatar.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- No explicit local/global state found.

#### 3. User Interactions & Methods
- **Event Listeners**: `onError`, `onSize`, `onClick`

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Local Interfaces**: `UserAvatarProps`

---

## Directory: `hooks/`

> [!TIP]
> Contains 5 file(s).

### `useAvatar.ts`

#### 1. File Path & Architecture
- **Target Export Path**: `hooks/useAvatar.ts`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `avatarBase64`, `loading`
- **Custom/Other Hooks**: `useAuth`, `useAvatar`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `doc`, `onSnapshot`, `setDoc`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `setDoc`, `onSnapshot`, `doc`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `useClickOutside.ts`

#### 1. File Path & Architecture
- **Target Export Path**: `hooks/useClickOutside.ts`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useClickOutside`, `useEvent`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `useEscapeKey.ts`

#### 1. File Path & Architecture
- **Target Export Path**: `hooks/useEscapeKey.ts`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useEscapeKey`

#### 3. User Interactions & Methods
- **Handler Methods**: `handleKeyDown`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `useMediaQuery.ts`

#### 1. File Path & Architecture
- **Target Export Path**: `hooks/useMediaQuery.ts`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `matches`
- **Custom/Other Hooks**: `useMediaQuery`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `query`

#### 5. Types & Interfaces
- No specific types/interfaces mapped.

---

### `usePermissions.ts`

#### 1. File Path & Architecture
- **Target Export Path**: `hooks/usePermissions.ts`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Custom/Other Hooks**: `useAuth`, `usePermissions`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- No database or backend integration detected.

#### 5. Types & Interfaces
- **Imported Schemas**: `HouseholdRole`, `HouseholdMember`

---

## Directory: `context/`

> [!TIP]
> Contains 6 file(s).

### `AppLockContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/AppLockContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `storedData`, `isUnlocked`, `failedAttempts`, `cooldownUntil`, `isBiometricsAvailable`, `dataLoaded`
- **Global Context**: `const context = useContext(AppLockContext)`
- **Custom/Other Hooks**: `useAuth`, `useToast`, `useData`, `useAppLock`

#### 3. User Interactions & Methods
- **Handler Methods**: `handleVisibilityChange`, `handleFailedAttempt`, `handleSuccessfulUnlock`, `handleForceRefresh`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `AppLockContextType`

---

### `AuthContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/AuthContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `user`, `loading`, `error`
- **Global Context**: `const context = useContext(AuthContext)`
- **Custom/Other Hooks**: `useAuth`

#### 3. User Interactions & Methods
- **Handler Methods**: `handleRedirectResult`, `handleSocialLogin`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `User`, `onAuthStateChanged`, `signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`, `sendEmailVerification`, `sendPasswordResetEmail`, `updateProfile`, `deleteUser`, `updatePassword`, `confirmPasswordReset`, `verifyPasswordResetCode`, `applyActionCode`, `checkActionCode`, `verifyBeforeUpdateEmail`, `setPersistence`, `browserLocalPersistence`, `signInWithPopup`, `signInWithRedirect`, `getRedirectResult`, `GoogleAuthProvider`, `GithubAuthProvider`, `FacebookAuthProvider`, `browserSessionPersistence`, `sendSignInLinkToEmail`, `isSignInWithEmailLink`, `signInWithEmailLink`
- **Local Firebase Utils**: `auth`, `googleProvider`, `githubProvider`, `facebookProvider`
- **Firestore/Auth Operations**: `limit`, `signIn`, `createUser`, `signOut`

#### 5. Types & Interfaces
- **Local Interfaces**: `AuthContextType`

---

### `DataContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/DataContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `state`, `isLoadingData`, `isOnboarding`, `systemStatus`
- **Global Context**: `const context = useContext(DataContext)`
- **Custom/Other Hooks**: `useAuth`, `useHousehold`, `useToast`, `useAvatar`, `useData`

#### 3. User Interactions & Methods
- **Handler Methods**: `handleOnline`, `handleOffline`

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `doc`, `setDoc`, `deleteDoc`, `onSnapshot`, `Unsubscribe`, `enableNetwork`, `disableNetwork`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `setDoc`, `deleteDoc`, `onSnapshot`, `doc`

#### 5. Types & Interfaces
- **Imported Schemas**: `AppState`, `Budget`, `Category`, `DashboardWidgetConfig`, `AnalyticsWidgetConfig`, `AnalyticsSection`, `Goal`, `OnboardingMeta`, `PrimaryGoal`, `RecurringTransaction`, `ShoppingItem`, `Transaction`, `TransactionType`, `Wallet`, `WalletType`, `ActivityActionType`
- **Local Interfaces**: `OnboardingWizardPayload`, `DataContextType`

---

### `HouseholdContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/HouseholdContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `households`, `isLoadingHouseholds`, `pendingInvites`, `householdInvites`, `activeWorkspace`
- **Global Context**: `const context = useContext(HouseholdContext)`
- **Custom/Other Hooks**: `useAuth`, `useAvatar`, `useHousehold`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firebase Core**: `collection`, `doc`, `getDoc`, `getDocs`, `setDoc`, `addDoc`, `updateDoc`, `deleteDoc`, `query`, `where`, `onSnapshot`, `arrayUnion`, `arrayRemove`, `Unsubscribe`
- **Local Firebase Utils**: `db`
- **Firestore/Auth Operations**: `getDocs`, `setDoc`, `addDoc`, `updateDoc`, `deleteDoc`, `onSnapshot`, `doc`, `collection`, `query`, `where`

#### 5. Types & Interfaces
- **Imported Schemas**: `Household`, `HouseholdInvite`, `HouseholdMember`, `HouseholdRole`, `Workspace`
- **Local Interfaces**: `HouseholdContextType`

---

### `ToastContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/ToastContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Local State (`useState`)**: `toasts`
- **Global Context**: `const context = useContext(ToastContext)`
- **Custom/Other Hooks**: `useToast`

#### 3. User Interactions & Methods
- **Event Listeners**: `onClose`

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`

#### 5. Types & Interfaces
- **Local Interfaces**: `ToastMessage`, `ToastContextType`

---

### `TourContext.tsx`

#### 1. File Path & Architecture
- **Target Export Path**: `context/TourContext.tsx`
- **Component Layout Structure**: Standard React Functional Component / Hook / Context Provider.

#### 2. Local & Global State Layout
- **Global Context**: `const context = useContext(TourContext)`
- **Custom/Other Hooks**: `useLocation`, `useNavigate`, `useData`, `useTranslation`, `useTour`

#### 3. User Interactions & Methods
- No direct user interactions mapped in this file.

#### 4. Database & Backend Integration Layer
- **Firestore/Auth Operations**: `doc`, `query`

#### 5. Types & Interfaces
- **Local Interfaces**: `TourContextType`

---

