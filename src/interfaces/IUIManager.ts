/*
 *  Power BI Date Slicer Visual
 *  
 *  Interface for UI component management
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

import { IDateRange, SelectionMode } from "../settings";
import { IDateHierarchySelection, DateHierarchyFormat } from "./IDateHierarchyManager";

/**
 * Interface for UI component management
 * Single Responsibility: Define contract for UI operations
 */
export interface IUIManager {
    /**
     * Create the main UI structure
     */
    createUI(): void;

    /**
     * Update the date range display
     * @param dateRange Current date range to display
     */
    updateDateRangeDisplay(dateRange: IDateRange): void;

    /**
     * Switch between range and hierarchy selection modes
     * @param mode The selection mode to switch to
     */
    switchSelectionMode(mode: SelectionMode): void;

    /**
     * Update the hierarchy UI with current selection
     * @param selection Current hierarchy selection
     * @param format The hierarchy format being used
     */
    updateHierarchyDisplay(selection: IDateHierarchySelection, format: DateHierarchyFormat): void;

    /**
     * Show/hide hierarchy controls
     * @param show Whether to show hierarchy controls
     */
    toggleHierarchyControls(show: boolean): void;

    /**
     * Show/hide debug information
     * @param show Whether to show debug info
     * @param debugInfo Debug information to display
     */
    toggleDebugInfo(show: boolean, debugInfo?: string[]): void;

    /**
     * Set up event handlers for UI components
     */
    setupEventHandlers(): void;

    /**
     * Apply visual styling based on settings
     */
    applyStyles(
        primaryColor: string, 
        secondaryColor: string, 
        fontSize: number,
        rangeSelectorStyles: { fontSize: number, fontFamily: string, color: string },
        hierarchyStyles: { fontSize: number, fontFamily: string, color: string },
        buttonStyles: { fontSize: number, fontFamily: string, color: string }
    ): void;
}
