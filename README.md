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

## Project Architecture

This project follows **SOLID principles** to ensure maintainability, testability, and scalability. Below is a detailed breakdown of the project structure.

### Source Code (`src/`)

| File / Folder | Description | Role & Responsibility |
|--------------|-------------|-----------------------|
| **`visual.ts`** | **Main Orchestrator** | The entry point of the visual. It implements the `IVisual` interface, manages the visual's lifecycle (`constructor`, `update`), and coordinates all services (`UIManager`, `FilterManager`, etc.). |
| **`settings.ts`** | **Configuration Model** | Defines the data structure for visual settings (Format pane). It uses `powerbi-visuals-utils-formattingmodel` to define slices and cards. |
| **`services/DateRangeCalculator.ts`** | **Business Logic** | Handles all date calculations. Contains logic for "Last X Days" and custom range validation. Pure logic, no UI dependencies. |
| **`services/FilterManager.ts`** | **Power BI Integration** | Manages interactions with the Power BI hosting environment. Responsible for applying, clearing, and restoring JSON filters. |
| **`services/UIManager.ts`** | **Presentation Layer** | Manages the DOM. Creates elements, handles events (clicks, changes), and updates the display. It observes the `visual.less` styles. |
| **`services/DebugLogger.ts`** | **Diagnostics** | A centralized logging service. It buffers logs and displays them in the visual's debug panel when enabled. |
| **`services/DateHierarchyManager.ts`** | **Hierarchy Logic** | Manages date hierarchy logic (Year/Quarter/Month/Day) when the visual is in hierarchy mode. |
| **`interfaces/`** | **Contracts** | TypeScript interfaces defining the shape of data and service contracts (e.g., `IDateRange`, `IVisualService`). |

### Configuration & Assets

| File | Description |
|------|-------------|
| **`style/visual.less`** | **Styling** | The LESS file containing all CSS styles. It uses nesting and variables for consistent theming. Includes responsive breakpoints. |
| **`capabilities.json`** | **Visual Capabilities** | Defines what the visual *can* do. Maps data roles (e.g., "Date Column") and formatting options to the Power BI pane. |
| **`pbiviz.json`** | **Metadata** | The main configuration for the visual package. Contains the GUID, version, author info, and build paths. |
| **`tsconfig.json`** | **TypeScript Config** | Configures the TypeScript compiler (target ES2022, source maps enabled, strict type checking). |
| **`eslint.config.mjs`** | **Linting Rules** | ESLint configuration using `eslint-plugin-powerbi-visuals` to enforce code quality and security best practices. |

---

## Internal Mechanics

### A. Power BI Visual Lifecycle
1.  **Constructor**: Called once when the visual loads. Initializes services (`UIManager`, `FilterManager`, etc.) and sets up the DOM.
2.  **Update**: Called whenever data, settings, or visual size changes.
    *   **Data View Check**: Verifies if a date column is bound.
    *   **Settings Parsing**: Converts Power BI settings into a usable TypeScript model.
    *   **State Reconciliation**: Checks if settings have changed to avoid unnecessary re-renders.
    *   **UI Update**: Refreshes the UI with the current state.
3.  **GetFormattingModel**: Called when the user opens the Format pane. Returns the dynamic settings model.

### B. Predefined Date Range Workflow
1.  **User Action**: User selects "Last 7 Days" from the dropdown.
2.  **Event Handling**: `UIManager` captures the change event.
3.  **Calculation**: `DateRangeCalculator` computes the start and end dates (e.g., `Today - 7 days` to `Today`).
4.  **Filter Application**: `FilterManager` constructs a Power BI Advanced Filter and calls `host.applyJsonFilter`.
5.  **Feedback**: The visual updates the "Current Range" display to show the calculated dates.

### C. Debug Mode Internals
*   When `debugMode` is enabled in settings, `DebugLogger` writes logs to an on-screen panel.
*   Logs include: Initialization steps, filter application details, and error messages.
*   **Performance**: The logger uses a circular buffer to prevent memory leaks and only renders to the DOM when the panel is visible.

---

## Developer Guide

### A. Installation
**Prerequisites**:
*   Node.js (v14+)
*   Power BI Visuals Tools (`npm install -g powerbi-visuals-tools`)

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
*   This starts a server on `https://localhost:8080`.
*   **To view in Power BI**:
    1.  Open Power BI Service or Desktop.
    2.  Enable "Developer Visual" in settings.
    3.  Add the "Developer Visual" from the visualization pane.
    4.  It will connect to your localhost server.

### C. Building for Production
Create the `.pbiviz` package:
```bash
npm run package
```
*   **Output**: The file is generated in the `dist/` folder.
*   **Versioning**: Update the `version` in `pbiviz.json` before packaging.
*   **GUID**: Do **NOT** change the GUID in `pbiviz.json` once the visual is published, or it will break existing reports.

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
*   **Date Column**: Drag a valid Date or Date/Time column into the "Date Column" field well.
*   *Note*: The visual requires a date column to function. If missing, it will log a warning in Debug Mode.

### 3. Configuration (Format Pane)
| Setting | Description |
|---------|-------------|
| **Default Range** | Choose the range applied on load (e.g., "Last 7 Days", "Last Day"). |
| **Selection Mode** | Switch between "Date Range" (standard) and "Hierarchy" (advanced). |
| **Primary Color** | Sets the background color of the header and buttons. |
| **Secondary Color** | Sets the hover state color for buttons. |
| **Font Size** | Adjusts the text size for accessibility (8px - 24px). |
| **Debug Mode** | Toggle to show the internal log panel. |

### 4. Troubleshooting
*   **"No date column found"**: Ensure a date field is added to the data role.
*   **Filter not applying**: Check if other visuals are cross-filtering this one. Enable Debug Mode to see the exact filter JSON being sent.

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

*   **DOM Manipulation**: The `UIManager` batches DOM updates. It checks if values have changed before touching the `textContent` or `innerHTML` to minimize reflows.
*   **Event Listeners**: Listeners are attached once during initialization. The visual avoids creating anonymous functions inside render loops.
*   **Filter Application**: The visual uses `jsonFilters` which are efficient. It avoids re-applying the same filter if the range hasn't changed.
*   **Large Datasets**: Since this is a slicer, it doesn't render thousands of data points. It only processes metadata, making it highly performant even with large models.

---

## License
MIT License
