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
            // Clear existing content safely
            while (this.container.firstChild) {
                this.container.removeChild(this.container.firstChild);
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

            // Clear existing content
            this.dateRangeDisplay.textContent = '';

            // Create elements safely
            const rangeInfo = document.createElement('div');
            rangeInfo.className = 'range-info';

            const rangeType = document.createElement('span');
            rangeType.className = 'range-type';
            rangeType.textContent = rangeTypeStr;

            const dateRangeSpan = document.createElement('span');
            dateRangeSpan.className = 'date-range';
            dateRangeSpan.textContent = `${startDateStr} - ${endDateStr}`;

            rangeInfo.appendChild(rangeType);
            rangeInfo.appendChild(dateRangeSpan);
            this.dateRangeDisplay.appendChild(rangeInfo);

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
            if (!this.debugPanel) return;

            if (show) {
                this.debugPanel.style.display = 'block';
                const logs = debugInfo || this.debugLogger.getLogs();
                
                // Clear existing content safely
                while (this.debugPanel.firstChild) {
                    this.debugPanel.removeChild(this.debugPanel.firstChild);
                }

                // Create debug header
                const debugHeader = document.createElement('div');
                debugHeader.className = 'debug-header';
                debugHeader.textContent = 'Debug Information';

                // Create debug content container
                const debugContent = document.createElement('div');
                debugContent.className = 'debug-content';

                // Add log entries
                logs.forEach(log => {
                    const debugLine = document.createElement('div');
                    debugLine.className = 'debug-line';
                    debugLine.textContent = log;
                    debugContent.appendChild(debugLine);
                });

                this.debugPanel.appendChild(debugHeader);
                this.debugPanel.appendChild(debugContent);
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
     * @param primaryColor Primary color for styling
     * @param secondaryColor Secondary color for styling
     * @param fontSize Font size for text
     */
    public applyStyles(primaryColor: string, secondaryColor: string, fontSize: number): void {
        try {
            const style = document.createElement('style');
            style.textContent = `
                .date-slicer-container {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    font-size: ${fontSize}px;
                    padding: 10px;
                    background: #ffffff;
                    border-radius: 4px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }

                .date-range-display {
                    background: ${primaryColor};
                    color: white;
                    padding: 12px;
                    border-radius: 4px;
                    text-align: center;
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
                }

                .range-selector, .custom-date-input {
                    width: 100%;
                    padding: 2px;
                    border: 1px solid #ccc;
                    border-radius: 4px;
                    font-size: ${fontSize}px;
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
                    margin-bottom: 2px;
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
                    padding: 10px;
                    border: none;
                    border-radius: 4px;
                    font-size: ${fontSize}px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }

                .btn-primary {
                    background: ${primaryColor};
                    color: white;
                }

                .btn-primary:hover {
                    background: ${secondaryColor};
                }

                .btn-secondary {
                    background: #6c757d;
                    color: white;
                }

                .btn-secondary:hover {
                    background: #545b62;
                }

                .btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .debug-panel {
                    margin-top: 15px;
                    padding: 10px;
                    background: #f8f9fa;
                    border: 1px solid #dee2e6;
                    border-radius: 4px;
                    max-height: 200px;
                    overflow-y: auto;
                }

                .debug-header {
                    font-weight: bold;
                    margin-bottom: 10px;
                    color: #495057;
                }

                .debug-content {
                    font-family: 'Courier New', monospace;
                    font-size: 11px;
                }

                .debug-line {
                    margin-bottom: 2px;
                    padding: 2px;
                }

                .debug-line:nth-child(even) {
                    background: rgba(0,0,0,0.05);
                }
            `;

            // Remove existing style if any
            const existingStyle = document.getElementById('date-slicer-styles');
            if (existingStyle) {
                existingStyle.remove();
            }

            style.id = 'date-slicer-styles';
            document.head.appendChild(style);

            this.debugLogger.logInfo("Styles applied successfully");
        } catch (error) {
            this.debugLogger.logError(`Failed to apply styles: ${error}`);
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
        if (this.rangeSelector) {
            this.rangeSelector.value = rangeType;
            this.handleRangeSelectionChange();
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
        this.currentMode = mode;
        this.debugLogger.logInfo(`Switching to ${mode} mode`);

        if (mode === SelectionMode.Range) {
            this.debugLogger.logInfo("Activating range mode");
            this.toggleHierarchyControls(false);
            this.showRangeControls(true);
        } else {
            this.debugLogger.logInfo("Activating hierarchy mode");
            this.showRangeControls(false);
            this.createHierarchyUI();
            this.toggleHierarchyControls(true);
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
        this.debugLogger.logInfo("Creating hierarchy UI");
        if (this.hierarchyContainer) {
            this.debugLogger.logInfo("Hierarchy container already exists");
            return; // Already created
        }

        // Create main hierarchy container
        this.hierarchyContainer = document.createElement('div');
        this.hierarchyContainer.className = 'hierarchy-container';

        // Create hierarchy section
        const hierarchySection = document.createElement('div');
        hierarchySection.className = 'hierarchy-section';

        // Create title
        const title = document.createElement('h4');
        title.textContent = 'Date Hierarchy Selection';
        hierarchySection.appendChild(title);

        // Create hierarchy row
        const hierarchyRow = document.createElement('div');
        hierarchyRow.className = 'hierarchy-row';

        // Create start date column
        const startCol = document.createElement('div');
        startCol.className = 'hierarchy-col';
        const startLabel = document.createElement('label');
        startLabel.textContent = 'Start Date:';
        const startControls = document.createElement('div');
        startControls.className = 'start-hierarchy-controls';
        startCol.appendChild(startLabel);
        startCol.appendChild(startControls);

        // Create end date column
        const endCol = document.createElement('div');
        endCol.className = 'hierarchy-col';
        const endLabel = document.createElement('label');
        endLabel.textContent = 'End Date:';
        const endControls = document.createElement('div');
        endControls.className = 'end-hierarchy-controls';
        endCol.appendChild(endLabel);
        endCol.appendChild(endControls);

        hierarchyRow.appendChild(startCol);
        hierarchyRow.appendChild(endCol);
        hierarchySection.appendChild(hierarchyRow);

        // Create action buttons
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'hierarchy-actions';

        const applyBtn = document.createElement('button');
        applyBtn.className = 'hierarchy-apply-btn';
        applyBtn.textContent = 'Apply Hierarchy Filter';

        const clearBtn = document.createElement('button');
        clearBtn.className = 'hierarchy-clear-btn';
        clearBtn.textContent = 'Clear Filter';

        actionsDiv.appendChild(applyBtn);
        actionsDiv.appendChild(clearBtn);
        hierarchySection.appendChild(actionsDiv);

        this.hierarchyContainer.appendChild(hierarchySection);
        this.container.appendChild(this.hierarchyContainer);

        // Get references to controls
        this.startHierarchyContainer = startControls;
        this.endHierarchyContainer = endControls;
        this.hierarchyApplyButton = applyBtn;
        this.hierarchyClearButton = clearBtn;

        // Setup event handlers for hierarchy controls
        this.setupHierarchyEventHandlers();

        // Initialize with current date hierarchy
        this.initializeHierarchyControls();
    }

    /**
     * Setup event handlers for hierarchy controls
     */
    private setupHierarchyEventHandlers(): void {
        if (this.hierarchyApplyButton) {
            this.hierarchyApplyButton.addEventListener('click', () => this.handleHierarchyApply());
        }

        if (this.hierarchyClearButton) {
            this.hierarchyClearButton.addEventListener('click', () => this.handleClearFilter());
        }
    }

    /**
     * Initialize hierarchy controls with current date
     */
    private initializeHierarchyControls(): void {
        const currentHierarchy = this.hierarchyManager.getCurrentDateHierarchy(this.currentHierarchyFormat);
        
        // Initialize start and end with current date
        this.currentHierarchySelection = {
            format: this.currentHierarchyFormat,
            startHierarchy: [...currentHierarchy],
            endHierarchy: [...currentHierarchy],
            isValid: true
        };

        this.refreshHierarchyDisplay();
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

    /**
     * Handle hierarchy apply action
     */
    private handleHierarchyApply(): void {
        if (!this.currentHierarchySelection || !this.currentHierarchySelection.isValid) {
            this.debugLogger.logError("Invalid hierarchy selection");
            return;
        }

        try {
            // Convert hierarchy to date range
            const { startDate, endDate } = this.hierarchyManager.convertHierarchyToDateRange(this.currentHierarchySelection);

            const dateRange: IDateRange = {
                startDate,
                endDate,
                type: DateRangeType.Custom
            };

            if (this.onApplyFilter) {
                this.onApplyFilter(dateRange);
            }

            this.debugLogger.logInfo("Hierarchy filter applied successfully");
        } catch (error) {
            this.debugLogger.logError(`Failed to apply hierarchy filter: ${error}`);
        }
    }
}
