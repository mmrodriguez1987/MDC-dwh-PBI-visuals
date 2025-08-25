/*
 *  Power BI Date Slicer Visual
 *  
 *  Interface Segregation Principle: Separate interface for date hierarchy management
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

/**
 * Supported date hierarchy formats
 */
export enum DateHierarchyFormat {
    YearMonthDay = "YYYY-MM-DD",
    QuarterMonthDay = "QQ-MM-DD", 
    YearMonthDate = "YYYY-MM-Date"
}

/**
 * Date hierarchy level representation
 */
export interface IDateHierarchyLevel {
    level: number;
    displayName: string;
    value: string | number;
    format: DateHierarchyFormat;
}

/**
 * Date hierarchy selection state
 */
export interface IDateHierarchySelection {
    format: DateHierarchyFormat;
    startHierarchy: IDateHierarchyLevel[];
    endHierarchy: IDateHierarchyLevel[];
    isValid: boolean;
}

/**
 * Interface for date hierarchy management services
 * Single Responsibility: Define contract for hierarchical date operations
 */
export interface IDateHierarchyManager {
    /**
     * Set the date hierarchy format
     * @param format The hierarchy format to use
     */
    setHierarchyFormat(format: DateHierarchyFormat): void;

    /**
     * Get available hierarchy levels for a given format
     * @param format The hierarchy format
     * @returns Array of available levels
     */
    getAvailableLevels(format: DateHierarchyFormat): string[];

    /**
     * Convert hierarchy selection to date range
     * @param selection The hierarchy selection
     * @returns Date range equivalent
     */
    convertHierarchyToDateRange(selection: IDateHierarchySelection): { startDate: Date, endDate: Date };

    /**
     * Build hierarchy levels for a given date and format
     * @param date The date to build hierarchy for
     * @param format The hierarchy format to use
     * @returns Array of hierarchy levels
     */
    buildHierarchyLevels(date: Date, format: DateHierarchyFormat): IDateHierarchyLevel[];

    /**
     * Validate hierarchy selection
     * @param selection The hierarchy selection to validate
     * @returns True if valid, false otherwise
     */
    validateHierarchySelection(selection: IDateHierarchySelection): boolean;

    /**
     * Get current date in hierarchy format
     * @param format The hierarchy format
     * @returns Current date as hierarchy levels
     */
    getCurrentDateHierarchy(format: DateHierarchyFormat): IDateHierarchyLevel[];
}
