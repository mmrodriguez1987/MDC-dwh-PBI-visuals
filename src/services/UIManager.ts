/*
 *  Power BI Date Slicer Visual
 *  
 *  UI Manager Implementation
 *  Single Responsibility: Handle all UI operations and rendering
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

import { IDateRange, DateRangeType, SelectionMode } from "../settings";
import { IUIManager } from "../interfaces/IUIManager";
import { IDateHierarchySelection, DateHierarchyFormat, IDateHierarchyLevel } from "../interfaces/IDateHierarchyManager";
import { DateRangeCalculator } from "../services/DateRangeCalculator";
import { DateHierarchyManager } from "../services/DateHierarchyManager";
import { DebugLogger } from "../services/DebugLogger";

/**
 * Implementation of UI management service
 * Single Responsibility: Manage UI components and interactions
 * Open/Closed Principle: Open for extension (new UI components), closed for modification
 */
export class UIManager implements IUIManager {
    private container: HTMLElement;
    private dateRangeCalculator: DateRangeCalculator;
    private hierarchyManager: DateHierarchyManager;
    private debugLogger: DebugLogger;

    // Current mode state
    private currentMode: SelectionMode = SelectionMode.Range;
    private currentHierarchyFormat: DateHierarchyFormat = DateHierarchyFormat.YearMonthDay;
    private hierarchySortOrder: string = 'asc'; // Default sort order

    // UI Elements - Range Mode
    private dateRangeDisplay: HTMLElement | null = null;
    private debugPanel: HTMLElement | null = null;
    private rangeSelector: HTMLSelectElement | null = null;
    private customStartDate: HTMLInputElement | null = null;
    private customEndDate: HTMLInputElement | null = null;
    private customDateContainer: HTMLElement | null = null;
    private applyButton: HTMLButtonElement | null = null;
    private clearButton: HTMLButtonElement | null = null;

    // UI Elements - Hierarchy Mode
    private hierarchyContainer: HTMLElement | null = null;
    private startHierarchyContainer: HTMLElement | null = null;
    private endHierarchyContainer: HTMLElement | null = null;
    private hierarchyApplyButton: HTMLButtonElement | null = null;
    private hierarchyClearButton: HTMLButtonElement | null = null;
    private currentHierarchySelection: IDateHierarchySelection | null = null;

    // Event handlers
    private onApplyFilter: ((dateRange: IDateRange) => void) | null = null;
    private onClearFilter: (() => void) | null = null;

    constructor(
        container: HTMLElement,
        dateRangeCalculator: DateRangeCalculator,
        hierarchyManager: DateHierarchyManager,
        debugLogger: DebugLogger
    ) {
        this.container = container;
        this.dateRangeCalculator = dateRangeCalculator;
        this.hierarchyManager = hierarchyManager;
        this.debugLogger = debugLogger;
    }

    /**
     * Create the main UI structure
     */
    public createUI(): void {
        try {
            // Check if UI already exists to avoid unnecessary reconstruction
            if (this.container.children.length > 0) {
                this.debugLogger.logInfo("UI already exists, skipping creation");
                return;
            }

            this.container.className = 'date-slicer-container';

            // Create main layout
            this.createDateRangeDisplay();
            this.createRangeSelector();
            this.createCustomDateInputs();
            this.createActionButtons();
            this.createDebugPanel();

            this.debugLogger.logInfo("UI created successfully");
        } catch (error) {
            this.debugLogger.logError(`Failed to create UI: ${error}`);
        }
    }

    /**
     * Update the date range display
     * @param dateRange Current date range to display
     */
    public updateDateRangeDisplay(dateRange: IDateRange): void {
        try {
            if (!this.dateRangeDisplay) return;

            const startDateStr = this.dateRangeCalculator.formatDate(dateRange.startDate);
            const endDateStr = this.dateRangeCalculator.formatDate(dateRange.endDate);
            const rangeTypeStr = this.dateRangeCalculator.getRangeTypeDisplayText(dateRange.type);
            const dateRangeText = `${startDateStr} - ${endDateStr}`;

            // Check if content actually changed to avoid unnecessary DOM updates
            const currentRangeType = this.dateRangeDisplay.querySelector('.range-type');
            const currentDateRange = this.dateRangeDisplay.querySelector('.date-range');

            if (currentRangeType && currentDateRange &&
                currentRangeType.textContent === rangeTypeStr &&
                currentDateRange.textContent === dateRangeText) {
                return;
            }

            // Reuse existing elements if they exist
            if (currentRangeType && currentDateRange) {
                currentRangeType.textContent = rangeTypeStr;
                currentDateRange.textContent = dateRangeText;
            } else {
                // Clear and recreate only if structure is missing (fallback)
                this.dateRangeDisplay.textContent = '';

                const rangeInfo = document.createElement('div');
                rangeInfo.className = 'range-info';

                const rangeType = document.createElement('span');
                rangeType.className = 'range-type';
                rangeType.textContent = rangeTypeStr;

                const dateRangeSpan = document.createElement('span');
                dateRangeSpan.className = 'date-range';
                dateRangeSpan.textContent = dateRangeText;

                rangeInfo.appendChild(rangeType);
                rangeInfo.appendChild(dateRangeSpan);
                this.dateRangeDisplay.appendChild(rangeInfo);
            }

            this.debugLogger.logInfo(`Updated date range display: ${startDateStr} to ${endDateStr}`);
        } catch (error) {
            this.debugLogger.logError(`Failed to update date range display: ${error}`);
        }
    }

    /**
     * Show/hide debug information
     * @param show Whether to show debug info
     * @param debugInfo Debug information to display (optional)
     */
    public toggleDebugInfo(show: boolean, debugInfo?: string[]): void {
        try {
            if (!this.debugPanel) {
                this.createDebugPanel();
                if (!this.debugPanel) return;
            }

            if (show) {
                this.debugPanel.style.display = 'block';
                this.debugPanel.style.opacity = '1';

                const logs = debugInfo || this.debugLogger.getLogs();

                // Efficiently update content
                let debugContent = this.debugPanel.querySelector('.debug-content');
                if (!debugContent) {
                    const debugHeader = document.createElement('div');
                    debugHeader.className = 'debug-header';
                    debugHeader.textContent = 'Debug Information';
                    this.debugPanel.appendChild(debugHeader);

                    debugContent = document.createElement('div');
                    debugContent.className = 'debug-content';
                    this.debugPanel.appendChild(debugContent);
                }

                // Clear content
                debugContent.textContent = '';

                // Add current timestamp
                const timestamp = new Date().toLocaleTimeString();
                const timestampLine = document.createElement('div');
                timestampLine.className = 'debug-line';
                timestampLine.textContent = `Last updated: ${timestamp}`;
                debugContent.appendChild(timestampLine);

                // Add log entries using a document fragment for batch insertion
                const fragment = document.createDocumentFragment();
                logs.forEach(log => {
                    const debugLine = document.createElement('div');
                    debugLine.className = 'debug-line';
                    debugLine.textContent = log;
                    fragment.appendChild(debugLine);
                });
                debugContent.appendChild(fragment);

            } else {
                this.debugPanel.style.display = 'none';
            }
        } catch (error) {
            this.debugLogger.logError(`Failed to toggle debug info: ${error}`);
        }
    }

    /**
     * Set up event handlers for UI components
     */
    public setupEventHandlers(): void {
        try {
            // Range selector change handler
            if (this.rangeSelector) {
                // Remove existing listeners to prevent duplication if called multiple times
                // Note: In a real scenario, we'd need named functions to removeEventListener, 
                // but here we rely on createUI guarding against recreation.
                // For safety, we can clone and replace the node to strip listeners if we were re-initializing,
                // but since createUI guards, we assume setupEventHandlers is called once per creation.

                this.rangeSelector.addEventListener('change', () => {
                    this.handleRangeSelectionChange();
                });
            }

            // Apply button handler
            if (this.applyButton) {
                this.applyButton.addEventListener('click', () => {
                    this.handleApplyFilter();
                });
            }

            // Clear button handler
            if (this.clearButton) {
                this.clearButton.addEventListener('click', () => {
                    this.handleClearFilter();
                });
            }

            // Custom date change handlers
            if (this.customStartDate) {
                this.customStartDate.addEventListener('change', () => {
                    this.validateCustomDates();
                });
            }

            if (this.customEndDate) {
                this.customEndDate.addEventListener('change', () => {
                    this.validateCustomDates();
                });
            }

            this.debugLogger.logInfo("Event handlers set up successfully");
        } catch (error) {
            this.debugLogger.logError(`Failed to setup event handlers: ${error}`);
        }
    }

    /**
     * Apply visual styling based on settings
     */
    public applyStyles(
        primaryColor: string, 
        secondaryColor: string, 
        fontSize: number,
        rangeSelectorStyles: { fontSize: number, fontFamily: string, color: string },
        hierarchyStyles: { fontSize: number, fontFamily: string, color: string },
        buttonStyles: { fontSize: number, fontFamily: string, color: string }
    ): void {
        try {
            // Reuse existing style element if it exists
            let style = document.getElementById('date-slicer-styles');
            if (!style) {
                style = document.createElement('style');
                style.id = 'date-slicer-styles';
                document.head.appendChild(style);
            }

            const newCss = `
                .date-slicer-container {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    font-size: ${fontSize}px !important;
                    padding: 10px;
                    background: #ffffff;
                    border-radius: 4px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    transition: all 0.3s ease;
                }

                .date-range-display {
                    background: ${primaryColor} !important;
                    color: white !important;
                    padding: 12px;
                    border-radius: 4px;
                    text-align: center;
                    transition: background-color 0.3s ease;
                }

                .range-type {
                    display: block;
                    font-weight: bold;
                    margin-bottom: 5px;
                }

                .date-range {
                    display: block;
                    font-size: 0.9em;
                    opacity: 0.9;
                }

                .control-label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: 500;
                    color: #333;
                    font-size: ${fontSize}px !important;
                }

                .range-selector, .custom-date-input {
                    width: 100%;
                    padding: 8px;
                    border: 1px solid #ccc;
                    border-radius: 4px;
                    font-size: ${rangeSelectorStyles.fontSize}px !important;
                    font-family: ${rangeSelectorStyles.fontFamily} !important;
                    color: ${rangeSelectorStyles.color} !important;
                    transition: border-color 0.3s ease;
                }

                .range-selector:focus, .custom-date-input:focus {
                    border-color: ${primaryColor};
                    outline: none;
                }

                .custom-dates-container {
                    display: none;
                }

                .custom-dates-container.show {
                    display: block;
                }

                .custom-date-row {
                    display: flex;
                    gap: 10px;
                    margin-bottom: 10px;
                }

                .custom-date-group {
                    flex: 1;
                }

                .action-buttons {
                    display: flex;
                    gap: 10px;
                    margin-top: 15px;
                }

                .btn {
                    flex: 1;
                    padding: 12px;
                    border: none;
                    border-radius: 4px;
                    font-size: ${buttonStyles.fontSize}px !important;
                    font-family: ${buttonStyles.fontFamily} !important;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                .btn-primary {
                    background: ${primaryColor} !important;
                    color: ${buttonStyles.color} !important;
                }

                .btn-primary:hover {
                    background: ${secondaryColor} !important;
                    transform: translateY(-1px);
                    color: ${buttonStyles.color} !important;
                }

                .btn-secondary {
                    background: #6c757d !important;
                    color: ${buttonStyles.color} !important;
                }

                .btn-secondary:hover {
                    background: #545b62 !important;
                    transform: translateY(-1px);
                    color: ${buttonStyles.color} !important;
                }

                .btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                    transform: none !important;
                }

                .debug-panel {
                    margin-top: 15px;
                    padding: 10px;
                    background: #f8f9fa;
                    border: 1px solid #dee2e6;
                    border-radius: 4px;
                    max-height: 200px;
                    overflow-y: auto;
                    font-size: ${fontSize}px !important;
                }

                .debug-header {
                    font-weight: bold;
                    margin-bottom: 10px;
                    color: #495057;
                }

                .debug-content {
                    font-family: 'Courier New', monospace;
                    font-size: ${Math.max(fontSize - 2, 10)}px !important;
                }

                .debug-line {
                    margin-bottom: 2px;
                    padding: 2px;
                }

                .debug-line:nth-child(even) {
                    background: rgba(0,0,0,0.05);
                }

                /* Hierarchy specific styles */
                .hierarchy-container {
                    font-size: ${hierarchyStyles.fontSize}px !important;
                    font-family: ${hierarchyStyles.fontFamily} !important;
                }

                .hierarchy-section h4 {
                    color: ${primaryColor} !important;
                    font-size: ${hierarchyStyles.fontSize + 2}px !important;
                }

                .hierarchy-apply-btn {
                    background: ${primaryColor} !important;
                    color: ${buttonStyles.color} !important;
                    padding: 12px;
                    border: none;
                    border-radius: 4px;
                    font-size: ${buttonStyles.fontSize}px !important;
                    font-family: ${buttonStyles.fontFamily} !important;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                .hierarchy-apply-btn:hover {
                    background: ${secondaryColor} !important;
                }

                .hierarchy-clear-btn {
                    background: #6c757d !important;
                    color: ${buttonStyles.color} !important;
                    padding: 12px;
                    border: none;
                    border-radius: 4px;
                    font-size: ${buttonStyles.fontSize}px !important;
                    font-family: ${buttonStyles.fontFamily} !important;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                /* Hierarchy Tree Styles */
                .hierarchy-tree-container {
                    max-height: 300px;
                    overflow-y: auto;
                    border: 1px solid #dee2e6;
                    border-radius: 4px;
                    background: white;
                    margin: 10px 0;
                }

                .tree-node {
                    border-bottom: 1px solid #f1f3f4;
                }

                .tree-node-header {
                    display: flex;
                    align-items: center;
                    padding: 8px 12px;
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }

                .tree-node-header:hover {
                    background-color: #f8f9fa;
                }

                .tree-expand-btn {
                    color: #6c757d;
                    margin-right: 8px;
                    font-size: 12px;
                    width: 16px;
                    text-align: center;
                    user-select: none;
                }

                .tree-checkbox {
                    margin-right: 8px;
                    cursor: pointer;
                }

                .tree-label {
                    flex: 1;
                    font-size: ${hierarchyStyles.fontSize}px !important;
                    font-family: ${hierarchyStyles.fontFamily} !important;
                    color: ${hierarchyStyles.color} !important;
                    user-select: none;
                }

                .tree-children {
                    padding-left: 24px;
                    background-color: #fafbfc;
                }

                .tree-node-year .tree-label {
                    font-weight: bold;
                    color: ${primaryColor};
                }

                .tree-node-month .tree-label {
                    font-weight: 500;
                    color: #495057;
                }

                .tree-node-quarter .tree-label {
                    font-weight: 600;
                    color: ${secondaryColor};
                }

                .tree-node-day .tree-label {
                    color: #6c757d;
                }

                .hierarchy-selection-info {
                    padding: 10px;
                    background: #e9ecef;
                    border-radius: 4px;
                    margin: 10px 0;
                    font-size: ${fontSize}px !important;
                    color: #495057;
                    text-align: center;
                }

                .hierarchy-actions {
                    display: flex;
                    gap: 10px;
                    margin-top: 15px;
                }
            `;

            // Only update if changed to avoid unnecessary reflows
            if (style.textContent !== newCss) {
                style.textContent = newCss;
                console.log("Applied new styles");
            }

        } catch (error) {
            this.debugLogger.logError(`Failed to apply styles: ${error}`);
            console.error("Error applying styles:", error);
        }
    }

    /**
     * Set event handler for apply filter action
     * @param handler The event handler function
     */
    public setOnApplyFilter(handler: (dateRange: IDateRange) => void): void {
        this.onApplyFilter = handler;
    }

    /**
     * Set event handler for clear filter action
     * @param handler The event handler function
     */
    public setOnClearFilter(handler: () => void): void {
        this.onClearFilter = handler;
    }

    /**
     * Set the selected range type
     * @param rangeType The range type to select
     */
    public setSelectedRangeType(rangeType: DateRangeType): void {
        console.log("UIManager.setSelectedRangeType called with:", rangeType);

        if (this.rangeSelector) {
            this.rangeSelector.value = rangeType;
            console.log("Range selector value set to:", rangeType);
            this.handleRangeSelectionChange();
        } else {
            console.log("Range selector not found");
        }
    }

    // Private UI creation methods
    private createDateRangeDisplay(): void {
        this.dateRangeDisplay = document.createElement('div');
        this.dateRangeDisplay.className = 'date-range-display';
        this.container.appendChild(this.dateRangeDisplay);
    }

    private createRangeSelector(): void {
        const controlsSection = document.createElement('div');
        controlsSection.className = 'controls-section';

        const controlGroup = document.createElement('div');
        controlGroup.className = 'control-group';

        const label = document.createElement('label');
        label.className = 'control-label';
        label.textContent = 'Select Date Range:';

        this.rangeSelector = document.createElement('select');
        this.rangeSelector.className = 'range-selector';

        // Add options safely
        const options = [
            { value: DateRangeType.LastDay, text: 'Last Day' },
            { value: DateRangeType.Last2Days, text: 'Last 2 Days' },
            { value: DateRangeType.Last7Days, text: 'Last 7 Days' },
            { value: DateRangeType.Last30Days, text: 'Last 30 Days' },
            { value: DateRangeType.Last90Days, text: 'Last 90 Days' },
            { value: DateRangeType.Custom, text: 'Custom Range' }
        ];

        options.forEach(optionData => {
            const option = document.createElement('option');
            option.value = optionData.value;
            option.textContent = optionData.text;
            this.rangeSelector.appendChild(option);
        });

        controlGroup.appendChild(label);
        controlGroup.appendChild(this.rangeSelector);
        controlsSection.appendChild(controlGroup);
        this.container.appendChild(controlsSection);
    }

    private createCustomDateInputs(): void {
        this.customDateContainer = document.createElement('div');
        this.customDateContainer.className = 'custom-dates-container';

        const customDateRow = document.createElement('div');
        customDateRow.className = 'custom-date-row';

        // Start date
        const startDateGroup = document.createElement('div');
        startDateGroup.className = 'custom-date-group';

        const startLabel = document.createElement('label');
        startLabel.className = 'control-label';
        startLabel.textContent = 'Start Date:';

        this.customStartDate = document.createElement('input');
        this.customStartDate.type = 'date';
        this.customStartDate.className = 'custom-date-input';

        startDateGroup.appendChild(startLabel);
        startDateGroup.appendChild(this.customStartDate);

        // End date
        const endDateGroup = document.createElement('div');
        endDateGroup.className = 'custom-date-group';

        const endLabel = document.createElement('label');
        endLabel.className = 'control-label';
        endLabel.textContent = 'End Date:';

        this.customEndDate = document.createElement('input');
        this.customEndDate.type = 'date';
        this.customEndDate.className = 'custom-date-input';

        endDateGroup.appendChild(endLabel);
        endDateGroup.appendChild(this.customEndDate);

        customDateRow.appendChild(startDateGroup);
        customDateRow.appendChild(endDateGroup);
        this.customDateContainer.appendChild(customDateRow);
        this.container.appendChild(this.customDateContainer);
    }

    private createActionButtons(): void {
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'action-buttons';

        this.applyButton = document.createElement('button');
        this.applyButton.className = 'btn btn-primary';
        this.applyButton.textContent = 'Apply Filter';

        this.clearButton = document.createElement('button');
        this.clearButton.className = 'btn btn-secondary';
        this.clearButton.textContent = 'Clear Filter';

        buttonContainer.appendChild(this.applyButton);
        buttonContainer.appendChild(this.clearButton);
        this.container.appendChild(buttonContainer);
    }

    private createDebugPanel(): void {
        this.debugPanel = document.createElement('div');
        this.debugPanel.className = 'debug-panel';
        this.debugPanel.style.display = 'none';
        this.container.appendChild(this.debugPanel);
    }

    // Event handlers
    private handleRangeSelectionChange(): void {
        if (!this.rangeSelector || !this.customDateContainer) return;

        const selectedRange = this.rangeSelector.value as DateRangeType;

        if (selectedRange === DateRangeType.Custom) {
            this.customDateContainer.classList.add('show');
            this.debugLogger.logInfo("Switched to custom date range mode");
        } else {
            this.customDateContainer.classList.remove('show');
            this.debugLogger.logInfo(`Switched to predefined range: ${selectedRange}`);
        }
    }

    private handleApplyFilter(): void {
        try {
            if (!this.rangeSelector) return;

            const selectedRange = this.rangeSelector.value as DateRangeType;
            let dateRange: IDateRange;

            if (selectedRange === DateRangeType.Custom) {
                if (!this.customStartDate?.value || !this.customEndDate?.value) {
                    this.debugLogger.logWarning("Custom dates not provided");
                    return;
                }

                const startDate = new Date(this.customStartDate.value);
                const endDate = new Date(this.customEndDate.value);
                dateRange = this.dateRangeCalculator.createCustomRange(startDate, endDate);
            } else {
                dateRange = this.dateRangeCalculator.calculateDateRange(selectedRange);
            }

            if (!this.dateRangeCalculator.isValidDateRange(dateRange)) {
                this.debugLogger.logError("Invalid date range selected");
                return;
            }

            if (this.onApplyFilter) {
                this.onApplyFilter(dateRange);
            }

            this.debugLogger.logInfo("Apply filter action triggered");
        } catch (error) {
            this.debugLogger.logError(`Failed to apply filter: ${error}`);
        }
    }

    private handleClearFilter(): void {
        try {
            if (this.onClearFilter) {
                this.onClearFilter();
            }
            this.debugLogger.logInfo("Clear filter action triggered");
        } catch (error) {
            this.debugLogger.logError(`Failed to clear filter: ${error}`);
        }
    }

    private validateCustomDates(): void {
        if (!this.customStartDate?.value || !this.customEndDate?.value || !this.applyButton) return;

        const startDate = new Date(this.customStartDate.value);
        const endDate = new Date(this.customEndDate.value);

        if (startDate > endDate) {
            this.applyButton.disabled = true;
            this.debugLogger.logWarning("Invalid custom date range: start date is after end date");
        } else {
            this.applyButton.disabled = false;
            this.debugLogger.logInfo("Custom date range validated successfully");
        }
    }

    /**
     * Switch between range and hierarchy selection modes
     */
    public switchSelectionMode(mode: SelectionMode): void {
        console.log("UIManager.switchSelectionMode called with mode:", mode);
        this.currentMode = mode;
        this.debugLogger.logInfo(`Switching to ${mode} mode`);

        if (mode === SelectionMode.Range) {
            this.debugLogger.logInfo("Activating range mode");
            console.log("Switching to range mode - hiding hierarchy, showing range controls");
            this.toggleHierarchyControls(false);
            this.showRangeControls(true);

            // Add visual feedback
            if (this.container) {
                this.container.setAttribute('data-mode', 'range');
                console.log("Set container data-mode to 'range'");
            }
        } else {
            this.debugLogger.logInfo("Activating hierarchy mode");
            console.log("Switching to hierarchy mode - hiding range, showing hierarchy controls");
            this.showRangeControls(false);

            console.log("About to call createHierarchyUI()");
            this.createHierarchyUI();
            console.log("createHierarchyUI() completed, hierarchyContainer is:", this.hierarchyContainer);

            this.toggleHierarchyControls(true);

            // Add visual feedback
            if (this.container) {
                this.container.setAttribute('data-mode', 'hierarchy');
                console.log("Set container data-mode to 'hierarchy'");
            }
        }

        // Force a visual refresh
        if (this.container) {
            this.container.style.opacity = '0.8';
            setTimeout(() => {
                if (this.container) {
                    this.container.style.opacity = '1';
                }
            }, 100);
            console.log("Applied visual transition feedback");
        }
    }

    /**
     * Update the hierarchy UI with current selection
     */
    public updateHierarchyDisplay(selection: IDateHierarchySelection, format: DateHierarchyFormat): void {
        this.currentHierarchySelection = selection;
        this.currentHierarchyFormat = format;

        if (this.hierarchyContainer) {
            this.refreshHierarchyDisplay();
        }
    }

    /**
     * Show/hide hierarchy controls
     */
    public toggleHierarchyControls(show: boolean): void {
        this.debugLogger.logInfo(`${show ? 'Showing' : 'Hiding'} hierarchy controls`);
        if (this.hierarchyContainer) {
            this.hierarchyContainer.style.display = show ? 'block' : 'none';
            this.debugLogger.logInfo(`Hierarchy container ${show ? 'shown' : 'hidden'}`);
        } else {
            this.debugLogger.logWarning("Hierarchy container is null");
        }
    }

    /**
     * Show/hide range controls
     */
    private showRangeControls(show: boolean = true): void {
        this.debugLogger.logInfo(`${show ? 'Showing' : 'Hiding'} range controls`);
        const elements = [this.rangeSelector, this.customDateContainer, this.applyButton, this.clearButton];
        elements.forEach((element, index) => {
            if (element) {
                element.style.display = show ? '' : 'none'; // Use '' instead of 'block' to preserve original display type
                this.debugLogger.logInfo(`Range element ${index} ${show ? 'shown' : 'hidden'}`);
            } else {
                this.debugLogger.logWarning(`Range element ${index} is null`);
            }
        });
    }

    /**
     * Create hierarchy-based UI
     */
    private createHierarchyUI(): void {
        console.log("createHierarchyUI() called");
        this.debugLogger.logInfo("Creating hierarchy UI");
        if (this.hierarchyContainer) {
            console.log("Hierarchy container already exists, reusing it");
            this.debugLogger.logInfo("Hierarchy container already exists");
            return; // Already created
        }

        console.log("Creating new hierarchy container");
        // Create main hierarchy container
        this.hierarchyContainer = document.createElement('div');
        this.hierarchyContainer.className = 'hierarchy-container';
        console.log("Created hierarchy container element:", this.hierarchyContainer);

        // Create hierarchy section
        const hierarchySection = document.createElement('div');
        hierarchySection.className = 'hierarchy-section';

        // Create title
        const title = document.createElement('h4');
        title.textContent = 'Date Hierarchy Selection';
        title.className = 'hierarchy-title';
        hierarchySection.appendChild(title);

        // Create tree container
        const treeContainer = document.createElement('div');
        treeContainer.className = 'hierarchy-tree-container';
        treeContainer.id = 'hierarchy-tree';

        // Create selection info
        const selectionInfo = document.createElement('div');
        selectionInfo.className = 'hierarchy-selection-info';
        selectionInfo.textContent = 'No dates selected';
        selectionInfo.id = 'hierarchy-selection-info';

        // Create action buttons
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'hierarchy-actions';

        const applyBtn = document.createElement('button');
        applyBtn.className = 'hierarchy-apply-btn btn-primary';
        applyBtn.textContent = 'Apply Selection';
        applyBtn.disabled = true;

        const clearBtn = document.createElement('button');
        clearBtn.className = 'hierarchy-clear-btn btn-secondary';
        clearBtn.textContent = 'Clear Selection';

        actionsDiv.appendChild(applyBtn);
        actionsDiv.appendChild(clearBtn);

        // Assemble the hierarchy UI
        hierarchySection.appendChild(treeContainer);
        hierarchySection.appendChild(selectionInfo);
        hierarchySection.appendChild(actionsDiv);

        this.hierarchyContainer.appendChild(hierarchySection);
        this.container.appendChild(this.hierarchyContainer);
        console.log("Hierarchy container appended to main container");

        // Store references
        this.hierarchyApplyButton = applyBtn;
        this.hierarchyClearButton = clearBtn;
        console.log("Set up hierarchy control references");

        // Setup event handlers for hierarchy controls
        this.setupHierarchyEventHandlers();

        // Initialize with current date hierarchy
        this.initializeHierarchyControls();

        console.log("createHierarchyUI() completed successfully");
        this.debugLogger.logInfo("Hierarchy UI created successfully");
    }

    /**
     * Setup event handlers for hierarchy controls
     */
    private setupHierarchyEventHandlers(): void {
        if (this.hierarchyApplyButton) {
            this.hierarchyApplyButton.addEventListener('click', () => this.handleHierarchyApply());
        }

        if (this.hierarchyClearButton) {
            this.hierarchyClearButton.addEventListener('click', () => this.handleHierarchyClear());
        }
    }

    /**
     * Handle hierarchy apply button click
     */
    private handleHierarchyApply(): void {
        const selectedNodes = document.querySelectorAll('.tree-checkbox:checked');
        const selectedDates: Date[] = [];

        console.log(`Processing ${selectedNodes.length} selected nodes for filtering`);

        selectedNodes.forEach(checkbox => {
            const node = checkbox.closest('.tree-node') as HTMLElement;
            const level = node.dataset.level;
            const value = node.dataset.value;

            console.log(`Processing node: level=${level}, value=${value}`);

            if (level === 'year') {
                const year = parseInt(value!);
                // Add all days in the year
                for (let month = 0; month < 12; month++) {
                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                    for (let day = 1; day <= daysInMonth; day++) {
                        selectedDates.push(new Date(year, month, day));
                    }
                }
            } else if (level === 'quarter') {
                // Find parent year and add all days in the quarter
                const yearNode = this.findParentNodeByLevel(node, 'year');
                const year = yearNode ? parseInt(yearNode.dataset.value!) : new Date().getFullYear();
                const quarter = parseInt(value!);

                // Calculate start and end months for the quarter
                const startMonth = (quarter - 1) * 3;
                const endMonth = quarter * 3 - 1;

                for (let month = startMonth; month <= endMonth; month++) {
                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                    for (let day = 1; day <= daysInMonth; day++) {
                        selectedDates.push(new Date(year, month, day));
                    }
                }
            } else if (level === 'month') {
                // Find parent year
                const yearNode = this.findParentNodeByLevel(node, 'year');
                const year = yearNode ? parseInt(yearNode.dataset.value!) : new Date().getFullYear();
                const month = parseInt(value!) - 1; // Month is 0-based

                // Add all days in the month
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                for (let day = 1; day <= daysInMonth; day++) {
                    selectedDates.push(new Date(year, month, day));
                }
            } else if (level === 'day') {
                // Find parent year and month
                const yearNode = this.findParentNodeByLevel(node, 'year');
                const monthNode = this.findParentNodeByLevel(node, 'month');
                const year = yearNode ? parseInt(yearNode.dataset.value!) : new Date().getFullYear();
                const month = monthNode ? parseInt(monthNode.dataset.value!) - 1 : 0; // Month is 0-based
                const day = parseInt(value!);

                selectedDates.push(new Date(year, month, day));
            }
        });

        console.log(`Generated ${selectedDates.length} individual dates for filtering`);

        if (selectedDates.length > 0) {
            // Sort dates
            selectedDates.sort((a, b) => a.getTime() - b.getTime());

            // For Power BI filtering, we need to create date ranges
            // Group consecutive dates into ranges for efficiency
            const dateRanges = this.groupConsecutiveDates(selectedDates);

            console.log(`Grouped into ${dateRanges.length} date ranges:`, dateRanges);

            // Apply the filter with all selected dates
            if (this.onApplyFilter) {
                // For multiple date selections, use a custom type that includes all dates
                const dateRange: IDateRange = {
                    startDate: selectedDates[0],
                    endDate: selectedDates[selectedDates.length - 1],
                    type: DateRangeType.Custom,
                    selectedDates: selectedDates // Add array of all selected dates
                };
                this.onApplyFilter(dateRange);
            }
            this.debugLogger.logInfo("Hierarchy filter applied successfully");
        }
    }

    /**
     * Find parent node by level type
     */
    private findParentNodeByLevel(node: HTMLElement, targetLevel: string): HTMLElement | null {
        let current = node.parentElement;

        while (current) {
            if (current.classList.contains('tree-node') && current.dataset.level === targetLevel) {
                return current;
            }
            current = current.parentElement;
        }

        return null;
    }

    /**
     * Group consecutive dates into ranges for efficient filtering
     */
    private groupConsecutiveDates(dates: Date[]): { start: Date, end: Date }[] {
        if (dates.length === 0) return [];

        const ranges: { start: Date, end: Date }[] = [];
        let rangeStart = dates[0];
        let rangeEnd = dates[0];

        for (let i = 1; i < dates.length; i++) {
            const currentDate = dates[i];
            const prevDate = dates[i - 1];

            // Check if dates are consecutive (difference of 1 day)
            const daysDiff = Math.floor((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

            if (daysDiff === 1) {
                // Extend current range
                rangeEnd = currentDate;
            } else {
                // End current range and start new one
                ranges.push({ start: rangeStart, end: rangeEnd });
                rangeStart = currentDate;
                rangeEnd = currentDate;
            }
        }

        // Add the last range
        ranges.push({ start: rangeStart, end: rangeEnd });

        return ranges;
    }

    /**
     * Handle hierarchy clear button click
     */
    private handleHierarchyClear(): void {
        // Uncheck all checkboxes
        const checkboxes = document.querySelectorAll('.tree-checkbox') as NodeListOf<HTMLInputElement>;
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });

        // Update selection info
        this.updateSelectionInfo();

        // Disable apply button
        if (this.hierarchyApplyButton) {
            this.hierarchyApplyButton.disabled = true;
        }

        // Clear any applied filters
        if (this.onClearFilter) {
            this.onClearFilter();
        }
    }

    /**
     * Initialize hierarchy controls with current date
     */
    private initializeHierarchyControls(): void {
        console.log("Initializing hierarchy controls");
        this.buildHierarchyTree();
    }

    /**
     * Build the hierarchy tree based on current format and data
     */
    private buildHierarchyTree(): void {
        const treeContainer = document.getElementById('hierarchy-tree');
        if (!treeContainer) return;

        // Clear existing tree
        while (treeContainer.firstChild) {
            treeContainer.removeChild(treeContainer.firstChild);
        }

        // Get sort order from settings (default to ascending)
        const sortOrder = this.getSortOrder();

        // Generate years (current year ± 5 years for demo)
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let year = currentYear - 2; year <= currentYear + 1; year++) {
            years.push(year);
        }

        // Sort years based on settings
        if (sortOrder === 'desc') {
            years.sort((a, b) => b - a);
        } else {
            years.sort((a, b) => a - b);
        }

        // Build tree structure
        years.forEach(year => {
            const yearNode = this.createTreeNode(year.toString(), year, 'year', null, sortOrder);
            treeContainer.appendChild(yearNode);
        });

        console.log("Hierarchy tree built successfully");
    }

    /**
     * Get sort order from settings
     */
    private getSortOrder(): string {
        return this.hierarchySortOrder;
    }

    /**
     * Set hierarchy sort order
     */
    public setHierarchySortOrder(sortOrder: string): void {
        this.hierarchySortOrder = sortOrder;
        this.debugLogger.logInfo(`Hierarchy sort order set to: ${sortOrder}`);

        // Rebuild tree if in hierarchy mode
        if (this.currentMode === SelectionMode.Hierarchy) {
            this.buildHierarchyTree();
        }
    }

    /**
     * Set hierarchy format
     */
    public setHierarchyFormat(format: DateHierarchyFormat): void {
        this.currentHierarchyFormat = format;
        this.debugLogger.logInfo(`Hierarchy format set to: ${format}`);

        // Rebuild tree if in hierarchy mode
        if (this.currentMode === SelectionMode.Hierarchy) {
            this.buildHierarchyTree();
        }
    }

    /**
     * Create a tree node element
     */
    private createTreeNode(displayName: string, value: any, level: string, parentDate: Date | null, sortOrder: string = 'asc'): HTMLElement {
        const nodeContainer = document.createElement('div');
        nodeContainer.className = `tree-node tree-node-${level}`;
        nodeContainer.dataset.level = level;
        nodeContainer.dataset.value = value.toString();

        // Create node header
        const nodeHeader = document.createElement('div');
        nodeHeader.className = 'tree-node-header';

        // Create expand/collapse button
        const expandBtn = document.createElement('span');
        expandBtn.className = 'tree-expand-btn';
        expandBtn.textContent = '▶';
        expandBtn.onclick = (e) => {
            e.stopPropagation();
            this.toggleTreeNode(nodeContainer, sortOrder);
        };

        // Create checkbox for selection
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'tree-checkbox';
        checkbox.onchange = () => this.onNodeSelectionChange(nodeContainer, checkbox.checked);

        // Create label
        const label = document.createElement('span');
        label.className = 'tree-label';
        label.textContent = displayName;
        label.onclick = () => this.toggleTreeNode(nodeContainer, sortOrder);

        nodeHeader.appendChild(expandBtn);
        nodeHeader.appendChild(checkbox);
        nodeHeader.appendChild(label);
        nodeContainer.appendChild(nodeHeader);

        // Create children container
        const childrenContainer = document.createElement('div');
        childrenContainer.className = 'tree-children';
        childrenContainer.style.display = 'none';
        nodeContainer.appendChild(childrenContainer);

        return nodeContainer;
    }

    /**
     * Toggle tree node expansion
     */
    private toggleTreeNode(nodeContainer: HTMLElement, sortOrder: string = 'asc'): void {
        const expandBtn = nodeContainer.querySelector('.tree-expand-btn') as HTMLElement;
        const childrenContainer = nodeContainer.querySelector('.tree-children') as HTMLElement;
        const level = nodeContainer.dataset.level;
        const value = nodeContainer.dataset.value;

        if (childrenContainer.style.display === 'none') {
            // Expand node
            expandBtn.textContent = '▼';
            childrenContainer.style.display = 'block';

            // Load children if not already loaded
            if (childrenContainer.children.length === 0) {
                this.loadTreeNodeChildren(nodeContainer, level!, value!, sortOrder);
            }
        } else {
            // Collapse node
            expandBtn.textContent = '▶';
            childrenContainer.style.display = 'none';
        }
    }

    /**
     * Load children for a tree node
     */
    private loadTreeNodeChildren(nodeContainer: HTMLElement, level: string, value: string, sortOrder: string = 'asc'): void {
        const childrenContainer = nodeContainer.querySelector('.tree-children') as HTMLElement;

        // Get current hierarchy format from settings
        const format = this.currentHierarchyFormat;

        if (level === 'year') {
            if (format === DateHierarchyFormat.QuarterMonthDay) {
                // Load quarters for this year
                const quarters = [
                    { name: 'Q1 (Jan-Mar)', value: 1 },
                    { name: 'Q2 (Apr-Jun)', value: 2 },
                    { name: 'Q3 (Jul-Sep)', value: 3 },
                    { name: 'Q4 (Oct-Dec)', value: 4 }
                ];

                // Sort quarters based on setting
                if (sortOrder === 'desc') {
                    quarters.reverse();
                }

                quarters.forEach((quarter) => {
                    const quarterNode = this.createTreeNode(quarter.name, quarter.value, 'quarter', new Date(parseInt(value), (quarter.value - 1) * 3, 1), sortOrder);
                    childrenContainer.appendChild(quarterNode);
                });
            } else {
                // Default YearMonthDay format - load months
                const months = [
                    { name: 'January', value: 1 }, { name: 'February', value: 2 }, { name: 'March', value: 3 },
                    { name: 'April', value: 4 }, { name: 'May', value: 5 }, { name: 'June', value: 6 },
                    { name: 'July', value: 7 }, { name: 'August', value: 8 }, { name: 'September', value: 9 },
                    { name: 'October', value: 10 }, { name: 'November', value: 11 }, { name: 'December', value: 12 }
                ];

                // Sort months based on setting
                if (sortOrder === 'desc') {
                    months.reverse();
                }

                months.forEach((month) => {
                    const monthNode = this.createTreeNode(month.name, month.value, 'month', new Date(parseInt(value), month.value - 1, 1), sortOrder);
                    childrenContainer.appendChild(monthNode);
                });
            }
        } else if (level === 'quarter') {
            // Load months for this quarter
            const yearNode = this.findParentNodeByLevel(nodeContainer, 'year');
            const year = yearNode ? parseInt(yearNode.dataset.value!) : parseInt(value);
            const quarter = parseInt(value);

            // Calculate months in this quarter
            const startMonth = (quarter - 1) * 3 + 1;
            const endMonth = quarter * 3;

            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];

            const months = [];
            for (let monthIndex = startMonth; monthIndex <= endMonth; monthIndex++) {
                months.push({ name: monthNames[monthIndex - 1], value: monthIndex });
            }

            // Sort months based on setting
            if (sortOrder === 'desc') {
                months.reverse();
            }

            months.forEach((month) => {
                const monthNode = this.createTreeNode(month.name, month.value, 'month', new Date(year, month.value - 1, 1), sortOrder);
                childrenContainer.appendChild(monthNode);
            });
        } else if (level === 'month') {
            // Load days for this month
            const yearNode = this.findParentNodeByLevel(nodeContainer, 'year');
            const year = yearNode ? parseInt(yearNode.dataset.value!) : parseInt(value);
            const month = parseInt(value);
            const daysInMonth = new Date(year, month, 0).getDate();

            const days = [];
            for (let day = 1; day <= daysInMonth; day++) {
                days.push(day);
            }

            // Sort days based on setting
            if (sortOrder === 'desc') {
                days.reverse();
            }

            days.forEach(day => {
                const dayNode = this.createTreeNode(day.toString(), day, 'day', new Date(year, month - 1, day), sortOrder);
                childrenContainer.appendChild(dayNode);
            });
        }
    }

    /**
     * Handle node selection change with cascading parent-child logic
     */
    private onNodeSelectionChange(nodeContainer: HTMLElement, isSelected: boolean): void {
        const level = nodeContainer.dataset.level;

        if (isSelected) {
            // When selecting a parent node, select all children
            this.selectNodeChildren(nodeContainer, true);

            // When selecting a child, check if all siblings are selected to select parent
            this.updateParentSelectionState(nodeContainer);
        } else {
            // When deselecting a parent node, deselect all children
            this.selectNodeChildren(nodeContainer, false);

            // When deselecting a child, deselect parent
            this.updateParentSelectionState(nodeContainer);
        }

        // Update selection info and apply button state
        this.updateSelectionInfo();

        // Enable/disable apply button
        const applyBtn = this.hierarchyApplyButton;
        if (applyBtn) {
            const hasSelection = document.querySelectorAll('.tree-checkbox:checked').length > 0;
            applyBtn.disabled = !hasSelection;
        }
    }

    /**
     * Select/deselect all children of a node
     */
    private selectNodeChildren(nodeContainer: HTMLElement, isSelected: boolean): void {
        const childrenContainer = nodeContainer.querySelector('.tree-children');
        if (!childrenContainer) return;

        const childCheckboxes = childrenContainer.querySelectorAll('.tree-checkbox') as NodeListOf<HTMLInputElement>;
        childCheckboxes.forEach(checkbox => {
            if (checkbox.checked !== isSelected) {
                checkbox.checked = isSelected;
                // Recursively handle children of children
                const childNode = checkbox.closest('.tree-node') as HTMLElement;
                if (childNode) {
                    this.selectNodeChildren(childNode, isSelected);
                }
            }
        });
    }

    /**
     * Update parent selection state based on children
     */
    private updateParentSelectionState(nodeContainer: HTMLElement): void {
        const parentContainer = this.getParentNode(nodeContainer);
        if (!parentContainer) return;

        const parentCheckbox = parentContainer.querySelector('.tree-checkbox') as HTMLInputElement;
        if (!parentCheckbox) return;

        // Check if all direct children are selected
        const siblingNodes = this.getSiblingNodes(nodeContainer);
        const allSiblingsSelected = siblingNodes.every(sibling => {
            const checkbox = sibling.querySelector('.tree-checkbox') as HTMLInputElement;
            return checkbox && checkbox.checked;
        });

        // Update parent checkbox state
        parentCheckbox.checked = allSiblingsSelected;

        // Recursively update grandparent
        this.updateParentSelectionState(parentContainer);
    }

    /**
     * Get parent node of current node
     */
    private getParentNode(nodeContainer: HTMLElement): HTMLElement | null {
        const childrenContainer = nodeContainer.parentElement;
        if (!childrenContainer || !childrenContainer.classList.contains('tree-children')) {
            return null;
        }

        return childrenContainer.parentElement as HTMLElement;
    }

    /**
     * Get all sibling nodes (including current node)
     */
    private getSiblingNodes(nodeContainer: HTMLElement): HTMLElement[] {
        const parentContainer = this.getParentNode(nodeContainer);
        if (!parentContainer) {
            // Root level nodes
            const treeContainer = document.getElementById('hierarchy-tree');
            if (!treeContainer) return [nodeContainer];
            return Array.from(treeContainer.querySelectorAll(':scope > .tree-node')) as HTMLElement[];
        }

        const childrenContainer = parentContainer.querySelector('.tree-children');
        if (!childrenContainer) return [nodeContainer];

        return Array.from(childrenContainer.querySelectorAll(':scope > .tree-node')) as HTMLElement[];
    }

    /**
     * Update selection information display
     */
    private updateSelectionInfo(): void {
        const selectionInfo = document.getElementById('hierarchy-selection-info');
        if (!selectionInfo) return;

        const selectedNodes = document.querySelectorAll('.tree-checkbox:checked');

        if (selectedNodes.length === 0) {
            selectionInfo.textContent = 'No dates selected';
        } else if (selectedNodes.length === 1) {
            const node = selectedNodes[0].closest('.tree-node') as HTMLElement;
            const level = node.dataset.level;
            const value = node.dataset.value;
            const label = node.querySelector('.tree-label')?.textContent || '';

            selectionInfo.textContent = `Selected: ${label} (${level})`;
        } else {
            selectionInfo.textContent = `${selectedNodes.length} items selected`;
        }
    }

    /**
     * Refresh hierarchy display based on current selection
     */
    private refreshHierarchyDisplay(): void {
        if (!this.currentHierarchySelection || !this.startHierarchyContainer || !this.endHierarchyContainer) {
            return;
        }

        // Clear existing controls
        while (this.startHierarchyContainer.firstChild) {
            this.startHierarchyContainer.removeChild(this.startHierarchyContainer.firstChild);
        }
        while (this.endHierarchyContainer.firstChild) {
            this.endHierarchyContainer.removeChild(this.endHierarchyContainer.firstChild);
        }

        // Create start hierarchy controls
        this.createHierarchyLevelControls(this.startHierarchyContainer, this.currentHierarchySelection.startHierarchy, 'start');

        // Create end hierarchy controls
        this.createHierarchyLevelControls(this.endHierarchyContainer, this.currentHierarchySelection.endHierarchy, 'end');
    }

    /**
     * Create controls for hierarchy levels
     */
    private createHierarchyLevelControls(container: HTMLElement, hierarchy: IDateHierarchyLevel[], prefix: string): void {
        hierarchy.forEach((level, index) => {
            const controlDiv = document.createElement('div');
            controlDiv.className = 'hierarchy-level-control';

            const label = document.createElement('label');
            label.textContent = `${level.displayName}:`;

            const input = document.createElement('input');
            input.type = 'number';
            input.value = level.value.toString();
            input.className = `hierarchy-input ${prefix}-${level.level}`;
            input.addEventListener('change', () => this.handleHierarchyLevelChange(prefix, index, parseInt(input.value)));

            controlDiv.appendChild(label);
            controlDiv.appendChild(input);
            container.appendChild(controlDiv);
        });
    }

    /**
     * Handle hierarchy level value change
     */
    private handleHierarchyLevelChange(prefix: string, levelIndex: number, value: number): void {
        if (!this.currentHierarchySelection) return;

        if (prefix === 'start') {
            this.currentHierarchySelection.startHierarchy[levelIndex].value = value;
        } else {
            this.currentHierarchySelection.endHierarchy[levelIndex].value = value;
        }

        // Validate selection
        this.currentHierarchySelection.isValid = this.hierarchyManager.validateHierarchySelection(this.currentHierarchySelection);

        // Enable/disable apply button based on validation
        if (this.hierarchyApplyButton) {
            this.hierarchyApplyButton.disabled = !this.currentHierarchySelection.isValid;
        }
    }

}
