# Power BI Date Range Slicer

[![Power BI API](https://img.shields.io/badge/Power%20BI%20API-5.3.0-blue.svg)](https://www.npmjs.com/package/powerbi-visuals-api) [![TypeScript](https://img.shields.io/badge/TypeScript-5.5.4-blue.svg)](https://www.typescriptlang.org/) [![D3.js](https://img.shields.io/badge/D3.js-7.9.0-orange.svg)](https://d3js.org/) [![License](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![Node.js](https://img.shields.io/badge/Node.js-14%2B-green.svg)](https://nodejs.org/) [![ESLint](https://img.shields.io/badge/ESLint-9.11.1-4B32C3.svg)](https://eslint.org/) [![Power BI Visuals Tools](https://img.shields.io/badge/pbiviz-6.1.3-yellow.svg)](https://www.npmjs.com/package/powerbi-visuals-tools)

![Power BI](https://img.shields.io/badge/Power%20BI-Compatible-FFD700.svg) ![Responsive](https://img.shields.io/badge/Design-Responsive-brightgreen.svg) ![Accessibility](https://img.shields.io/badge/Accessibility-WCAG%202.1-blue.svg) ![SOLID](https://img.shields.io/badge/Architecture-SOLID-purple.svg)

A comprehensive and customizable date range slicer for Power BI that provides intuitive date filtering capabilities with predefined ranges and custom date selection options.

## Overview

### Problem Statement

Power BI's built-in date slicers often lack the flexibility and user-friendliness needed for common business scenarios. Users frequently need to filter data by common time periods like "Last 7 Days" or "Last 30 Days", but the standard date slicer requires manual date selection each time. Additionally, there's no easy way to:

- Quickly switch between common date ranges
- See the currently selected date range at a glance
- Debug filtering issues
- Customize the appearance to match corporate branding
- Have a responsive design that works across different screen sizes

### Solution

This custom Power BI visual provides:

- **Predefined Quick Ranges**: One-click selection for Last Day, Last 7, 30, and 90 days.
- **Custom Date Range**: Manual date selection for specific periods.
- **Visual Date Range Display**: Clear indication of the currently active date filter.
- **Debug Mode**: Troubleshooting capabilities for filter operations.
- **Customizable Styling**: Colors, fonts, and appearance options.
- **Responsive Design**: Adapts to different visual sizes and orientations.
- **Accessibility Support**: Keyboard navigation and high contrast mode.

---

## Architecture Overview

This visual is built on the **Power BI Visuals API** and follows a **Service-Oriented Architecture (SOA)** with strict **Separation of Concerns**. Also, the project adheres to **SOLID principles** to ensure maintainability, testability, and scalability.

### High-Level Design

- **UI Layer (`UIManager`)**: Handles all DOM manipulations, event listeners, and style applications. It observes the settings and updates the interface without containing business logic.
- **Business Logic (`DateRangeCalculator`, `DateHierarchyManager`)**: Pure TypeScript classes responsible for date math, hierarchy navigation, and validation. They do not depend on the Power BI host or DOM.
- **Integration Layer (`FilterManager`)**: acts as the bridge to the Power BI host, translating internal date objects into `IAdvancedFilter` JSON structures.
- **Orchestration (`Visual`)**: The entry point that wires all services together and manages the visual's lifecycle (`constructor`, `update`).

### 1. User Interaction Flow

The following activity diagram illustrates how the visual handles user inputs, from initialization to filter application.

```mermaid
graph TD
    Start([Visual Load]) --> Init[Initialize Services]
    Init --> CheckDef{First Load?}

    %% Default Range Logic
    CheckDef -- Yes --> CalcDefault[Calculate Default Range]
    CalcDefault --> ApplyDef[Apply Default Filter]
    CheckDef -- No --> CheckFilters{Existing Filter?}
    CheckFilters -- Yes --> Restore[Restore UI State]
    CheckFilters -- No --> Restore
    ApplyDef --> Idle
    Restore --> Idle([Idle / Ready])

    %% User Interaction
    Idle --> UserInput[/User Action/]
    UserInput --> ModeCheck{Selection Mode}

    %% Range Mode
    ModeCheck -- Date Range --> RangeType{Range Type}
    RangeType -- Predefined --> CalcPre[Calculate Dates]
    RangeType -- Custom --> PickDates[User Picks Dates]

    %% Hierarchy Mode
    ModeCheck -- Hierarchy --> HierSelect[Select Year/Qtr/Month]

    %% Application Flow
    CalcPre --> ApplyClick[Click Apply]
    PickDates --> ApplyClick
    HierSelect --> ApplyClick

    ApplyClick --> Normalize[Normalize Dates to UTC]
    Normalize --> FilterConst[Construct JSON Filter]
    FilterConst --> DebugLog{Debug Mode?}
    DebugLog -- On --> Log[Log Filter Params]
    DebugLog -- Off --> PBICall
    Log --> PBICall[Host.applyJsonFilter]

    PBICall --> UpdateUI[Update Visual Feedback]
    UpdateUI --> Idle
```

### 2. Core Class Structure

The relationships between the main classes demonstrate the dependency flow. `Visual` owns the services, while services interact through defined interfaces.

```mermaid
classDiagram
    class Visual {
        -uiManager: UIManager
        -filterManager: FilterManager
        -dateRangeCalculator: DateRangeCalculator
        +update(options)
        +constructor(options)
    }

    class UIManager {
        -target: HTMLElement
        -dateRangeCalculator: DateRangeCalculator
        +createUI()
        +updateDateRangeDisplay()
        +applyStyles()
    }

    class FilterManager {
        -debugLogger: DebugLogger
        +applyDateFilter(dateRange)
        +clearFilters()
        +hasDateColumn()
    }

    class DateRangeCalculator {
        +calculateDateRange(type)
        +createCustomRange(start, end)
        +subtractDaysUTC(date, days)
    }

    class DateHierarchyManager {
        -currentFormat: DateHierarchyFormat
        +buildHierarchyLevels()
        +convertHierarchyToDateRange()
    }

    class DebugLogger {
        +logInfo(msg)
        +logError(msg)
        +getFormattedLogs()
    }

    Visual *-- UIManager
    Visual *-- FilterManager
    Visual *-- DateRangeCalculator
    Visual *-- DateHierarchyManager
    Visual ..> DebugLogger : Uses

    UIManager --> DateRangeCalculator : Uses for defaults
    UIManager --> DateHierarchyManager : Uses for tree
    FilterManager ..> PowerBIHost : Calls applyJsonFilter
    FilterManager --> DebugLogger : Logs actions
```

### Source Code Structure (`src/`)

| File / Folder                          | Description              | Role & Responsibility                                                                                                                                                                              |
| -------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`visual.ts`**                        | **Main Orchestrator**    | The entry point of the visual. It implements the `IVisual` interface, manages the visual's lifecycle (`constructor`, `update`), and coordinates all services (`UIManager`, `FilterManager`, etc.). |
| **`settings.ts`**                      | **Configuration Model**  | Defines the data structure for visual settings (Format pane). It uses `powerbi-visuals-utils-formattingmodel` to define slices and cards.                                                          |
| **`services/DateRangeCalculator.ts`**  | **Business Logic**       | Handles all date calculations. Contains logic for "Last X Days" and custom range validation. Pure logic, no UI dependencies.                                                                       |
| **`services/FilterManager.ts`**        | **Power BI Integration** | Manages interactions with the Power BI hosting environment. Responsible for applying, clearing, and restoring JSON filters.                                                                        |
| **`services/UIManager.ts`**            | **Presentation Layer**   | Manages the DOM. Creates elements, handles events (clicks, changes), and updates the display. It observes the `visual.less` styles.                                                                |
| **`services/DebugLogger.ts`**          | **Diagnostics**          | A centralized logging service. It buffers logs and displays them in the visual's debug panel when enabled.                                                                                         |
| **`services/DateHierarchyManager.ts`** | **Hierarchy Logic**      | Manages date hierarchy logic (Year/Quarter/Month/Day) when the visual is in hierarchy mode.                                                                                                        |

### Configuration & Assets

| File                    | Description             |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **`style/visual.less`** | **Styling**             | The LESS file containing all CSS styles. It uses nesting and variables for consistent theming. Includes responsive breakpoints. |
| **`capabilities.json`** | **Visual Capabilities** | Defines what the visual _can_ do. Maps data roles (e.g., "Date Column") and formatting options to the Power BI pane.            |
| **`pbiviz.json`**       | **Metadata**            | The main configuration for the visual package. Contains the GUID, version, author info, and build paths.                        |

---

## Developer Guide

### A. Installation

**Prerequisites**:

- Node.js (v14+)
- Power BI Visuals Tools (`npm install -g powerbi-visuals-tools`)

**Setup**:

```bash
# Clone the repository
git clone <repo-url>
cd wasd-m2c-dwh-PBI-visuals

# Install dependencies
npm install
```

### B. Running in Development Mode

Start the local development server:

```bash
npm run start
```

- This starts a server on `https://localhost:8080`.
- **To view in Power BI**:
  1.  Open Power BI Service or Desktop.
  2.  Enable "Developer Visual" in settings.
  3.  Add the "Developer Visual" from the visualization pane.
  4.  It will connect to your localhost server.

### C. Building for Production

Create the `.pbiviz` package:

```bash
npm run package
```

- **Output**: The file is generated in the `dist/` folder.
- **Versioning**: Update the `version` in `pbiviz.json` before packaging.
- **GUID**: Do **NOT** change the GUID in `pbiviz.json` once the visual is published, or it will break existing reports.

### D. Linting

Ensure code quality before committing:

```bash
npm run lint
```

---

## Usage Documentation

### 1. Adding the Visual

Import the `.pbiviz` file into Power BI Desktop. Drag the visual onto the canvas.

### 2. Binding Data

- **Date Column**: Drag a valid Date or Date/Time column into the "Date Column" field well.
- _Note_: The visual requires a date column to function. If missing, it will log a warning in Debug Mode.

## Configuration

The visual provides extensive formatting options in the Power BI Format Pane, organized by category.

### 1. General Settings

| Setting                | Description                                                          | Impact                                                       |
| :--------------------- | :------------------------------------------------------------------- | :----------------------------------------------------------- |
| **Selection Mode**     | Toggle between **Date Range** (List) and **Date Hierarchy** (Tree).  | Changes the entire selection interface.                      |
| **Default Range**      | The date range to apply when the report loads (e.g., "Last 7 Days"). | **Only applied on first load** if no other filter exists.    |
| **Allow Custom Range** | Show/Hide the custom date inputs.                                    | Hides the ability to pick specific start/end dates manually. |

### 2. Styling & Fonts

Customize the appearance to match your report theme.

| Component     | Properties Available                      | Description                                        |
| :------------ | :---------------------------------------- | :------------------------------------------------- |
| **Global**    | Font Size, Primary Color, Secondary Color | Base styles for the container.                     |
| **Dropdown**  | Font Family, Size, Color                  | Specific styling for the range selector combo box. |
| **Hierarchy** | Font Family, Size, Color                  | Styling for the year/month/day tree nodes.         |
| **Buttons**   | Font Family, Size, Color                  | Styling for "Apply" and "Clear" buttons.           |

### 3. Debugging

| Setting        | Description                                                                                                                                                                        |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Debug Mode** | Enables the on-screen log panel. Shows real-time logs of filter construction, date normalization (UTC), and API calls. Useful for verifying exactly what JSON is sent to Power BI. |

---

## Access & Permissions

### Data Requirements

- **Date Column**: The visual **strictly requires** a single Date or Date/Time column bound to the data role.
- **Cardinality**: Works efficiently with high-cardinality date columns as it relies on metadata filtering, not row-level data rendering.

### Filter Interaction

The visual interacts with the Power BI filter context as follows:

1.  **Incoming Filters**: It respects filters from other visuals (e.g., if a Slicer filters the page to "2023", this visual receives that context).
2.  **Outgoing Filters**: It pushes a standard `AdvancedFilter` JSON to the report.
    - **Scope**: Filters the table and column bound to the visual.
    - **Logic**: Uses `GreaterThanOrEqual` and `LessThanOrEqual` operators.
3.  **Conflict Resolution**:
    - The visual's filter is **merged** with existing page/report filters on other columns.
    - It **overrides** existing filters on the _specific date column_ it controls.

### Limitations

- **Timezone**: All dates are normalized to start/end of day in **UTC** to prevent "off-by-one" errors across timezones.
- **Bookmarks**: The visual supports bookmarks, but `Default Range` logic only runs on the initial "fresh" load of the visual, not necessarily on every bookmark switch if the visual state is preserved.

---

## Troubleshooting

### Common Issues

#### 1. "No date column found"

- **Cause**: The field well "Date Column" is empty.
- **Fix**: Drag a valid Date field into the visual.

#### 2. Filter Not Applying

- **Cause**: Cross-filtering from another visual might be restricting the data to an empty set, or the target column name is ambiguous.
- **Fix**: Enable **Debug Mode**. Check the log for `ApplyFilter`. Verify the `filterJson` target matches your dataset table/column names.

#### 3. Default Range Not Working

- **Behavior**: Default Range is **skipped** if the report was saved with a filter already active on that column.
- **Fix**: Clear filters on the date column, save the report, and reload.

#### 4. Dates Shifting by 1 Day

- **Cause**: Timezone offsets in local browser vs Power BI Service.
- **Fix**: This has been patched in v1.2.5.0. The visual now explicitly handles UTC normalization. Ensure you are on the latest version.

---

## Extensibility

### How to Add a New Predefined Date Range

1.  **Update Enum**: Add the new type to `DateRangeType` in `src/settings.ts`.
2.  **Update Logic**: Add a case in `calculateDateRange` in `src/services/DateRangeCalculator.ts`.
3.  **Update UI**: Add the option to the dropdown array in `createRangeSelector` in `src/services/UIManager.ts`.
4.  **Update Settings**: Add the mapping in `visual.ts` inside `updateFormattingSettings`.

### How to Add a New Setting

1.  **Capabilities**: Add the property to `objects` in `capabilities.json`.
2.  **Model**: Define the property in `src/settings.ts` using `FormattingSettingsCard`.
3.  **Visual**: Map the new setting in `updateFormattingSettings` in `src/visual.ts`.
4.  **Usage**: Access the value via `this.formattingSettings.cardName.propertyName.value`.

---

## Performance Considerations

- **DOM Manipulation**: The `UIManager` batches DOM updates. It checks if values have changed before touching the `textContent` or `innerHTML` to minimize reflows.
- **Event Listeners**: Listeners are attached once during initialization. The visual avoids creating anonymous functions inside render loops.
- **Filter Application**: The visual uses `jsonFilters` which are efficient. It avoids re-applying the same filter if the range hasn't changed.
- **Large Datasets**: Since this is a slicer, it doesn't render thousands of data points. It only processes metadata, making it highly performant even with large models.

---

## License

MIT License

---

## Version History

### [1.2.5.0] - 2025-12-18

#### Fixed

- **Date Range Shift**: Fixed a bug where a custom date range shifted by -1 day upon applying filter due to timezone issues. Now uses UTC-safe dates.
- **Default Range on Load**: Visual now correctly applies the configured "Default Range" filter once when the report loads (if no other filter is present).

#### Added

- **Font Customization**: Added granular font settings (Family, Size, Color) for the Range Dropdown, Hierarchy Tree, and Action Buttons.
- **Enhanced Debug Logging**: Debug panel now logs specific parameters being sent to Power BI for every apply action.
- **Icon**: Updated visual icon to a calendar icon.

### [1.2.4.0] - 2025-08-26

#### Fixed

- **Visual Feedback**: Enhanced styling with `!important` rules to override Power BI defaults
- **Immediate Updates**: Added forced DOM reflow to ensure visual refreshes
- **Transition Effects**: Added smooth 0.3-second transitions for all setting changes
- **Mode Switching**: Enhanced visual feedback when switching between Range/Hierarchy modes

#### Added

- **Visual Transitions**: Smooth animations for color and font changes
- **Force Refresh**: DOM manipulation to ensure visual updates are visible
- **Enhanced Debug Panel**: Timestamp, border effects, and improved styling
- **Mode Indicators**: Data attributes and opacity transitions for mode switching

#### Technical

- CSS styles now use `!important` for critical properties
- Added forced reflow mechanism (`display: none` → `offsetHeight` → `display: ''`)
- Enhanced console logging with color and font values
- Improved visual feedback for all settings changes

### [1.2.3.0] - 2025-08-26

#### Fixed

- **Settings Application**: Enhanced settings processing to ensure changes are properly applied to the visual
- **Debug Logging**: Added comprehensive console logging for settings changes and UI updates
- **UI Updates**: Improved UI refresh logic when settings change
- **Style Application**: Fixed style element management to prevent conflicts
- **Settings Visibility**: Improved troubleshooting for settings not applying correctly

#### Added

- **Enhanced Debugging**: Console logging for all major settings operations
- **Settings Troubleshooting Guide**: Comprehensive guide for debugging settings issues
- **UI State Logging**: Detailed logging for UI component state changes

#### Technical

- Enhanced `applySettings()` method with detailed logging
- Improved `UIManager.applyStyles()` with better style element management
- Added logging to `toggleDebugInfo()` and `setSelectedRangeType()` methods
- Fixed variable naming conflicts in style management

### [1.2.2.0] - 2025-08-26

#### Added

- **Hierarchical Date Selection Mode**: New selection mode allowing users to define date ranges using hierarchical date structures
- **Multiple Hierarchy Formats**: Support for three hierarchy formats:
  - `YYYY-MM-DD` (Year-Month-Day)
  - `QQ-MM-DD` (Quarter-Month-Day)
  - `YYYY-MM-Date` (Year-Month-Date)
- **Selection Mode Toggle**: Users can switch between "Date Range" and "Date Hierarchy" modes in settings
- **Conditional Settings Visibility**: Hierarchy format setting only appears when hierarchy mode is selected
- **Enhanced Debug Logging**: Comprehensive logging for hierarchy operations and mode switching
- **New Service Architecture**:
  - `DateHierarchyManager` service for hierarchy operations
  - `IDateHierarchyManager` interface following SOLID principles
- **Responsive Hierarchy UI**: Clean, modern interface for hierarchy-based date selection
- **Advanced Error Handling**: Robust error handling for hierarchy conversions and validations

#### Changed

- **Settings Panel**: Reorganized to support both range and hierarchy modes
- **UI Architecture**: Enhanced UIManager to support dual-mode operation
- **Capabilities Configuration**: Simplified data roles to focus on date column requirements
- **Code Architecture**: Improved adherence to SOLID principles with new interfaces and services

#### Fixed

- **Settings Panel Issues**: Resolved conflicts between manual object definitions and FormattingSettingsService
- **Settings Initialization**: Fixed missing FormattingSettings initialization in constructor
- **Data Role Definition**: Improved from generic category/measure to specific date column role
- **DOM Security**: Replaced innerHTML usage with secure DOM manipulation methods
- **Visual Styling**: Enhanced responsive design and accessibility features

#### Technical Improvements

- **SOLID Principles**: Full adherence with proper dependency injection and interface segregation
- **Type Safety**: Complete TypeScript implementation with comprehensive interfaces
- **Security**: Secure DOM manipulation without innerHTML for user data
- **Performance**: Optimized UI rendering with lazy loading for hierarchy controls
- **Documentation**: Comprehensive inline documentation and implementation guides

---

### [1.2.1.3] - Previous Version

#### Features

- Date range selection with predefined options (Last 2/7/30/90 days)
- Custom date range selection
- Visual date range display
- Debug mode for troubleshooting
- Customizable styling (colors, fonts)
- Responsive design
- Apply/Clear filter functionality

#### Technical Stack

- Power BI API 5.3.0
- TypeScript 5.5.4
- D3.js 7.9.0
- LESS styling
- ESLint for code quality

---

## Migration Guide

### From 1.2.1.3 to 1.2.2.0

**For End Users:**

- All existing functionality preserved
- New "Selection Mode" option in settings panel
- Choose between "Date Range" (existing) and "Date Hierarchy" (new) modes
- Hierarchy mode provides new date selection interface

**For Developers:**

- New interfaces and services added
- Existing APIs maintained for backward compatibility
- Enhanced error handling and debugging
- Updated capabilities.json (simplified data roles)

**Breaking Changes:**

- None - fully backward compatible

**New Dependencies:**

- No new external dependencies added
- Enhanced internal service architecture

---

## Future Roadmap

- Custom hierarchy format definitions
- Preset hierarchy ranges
- Enhanced localization support
- Advanced validation rules
- Performance optimizations
- Extended accessibility features
