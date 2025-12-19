/*
 *  Power BI Date Slicer Visual
 *  
 *  Filter Manager Implementation
 *  Single Responsibility: Handle all filter operations with Power BI
 *  
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 */

"use strict";

import powerbi from "powerbi-visuals-api";
import { IDateRange } from "../settings";
import { IFilterManager } from "../interfaces/IFilterManager";
import { DebugLogger } from "./DebugLogger";

import FilterAction = powerbi.FilterAction;

/**
 * Implementation of filter management service
 * Single Responsibility: Manage Power BI filters
 * Dependency Inversion: Depends on abstractions (interfaces), not concretions
 */
export class FilterManager implements IFilterManager {
    private dateColumnTarget: powerbi.data.ISQExpr | null = null;
    private dateColumnName: string | null = null;
    private tableQualifiedName: string | null = null;
    private lastAppliedRange: IDateRange | null = null;
    private debugLogger: DebugLogger;

    constructor(debugLogger?: DebugLogger) {
        // Optional logger to maintain backward compatibility if needed, but we typically inject it
        this.debugLogger = debugLogger || new DebugLogger();
    }

    /**
     * Apply date filter to the report
     * @param dateRange Date range to apply as filter
     * @param host Power BI visual host for applying filters
     */
    public applyDateFilter(dateRange: IDateRange, host: powerbi.extensibility.visual.IVisualHost): void {
        try {
            const startIso = dateRange.startDate.toISOString();
            const endIso = dateRange.endDate.toISOString();
            
            // Log entry as required by requirements
            // ApplyFilter: mode=DateRange, type=Custom, uiStart=..., uiEnd=..., appliedStart=..., appliedEnd=..., filterJson=...
            // Note: We don't have explicit "SelectionMode" here, but we have range.type.
            const logMessage = `ApplyFilter: type=${dateRange.type}, uiStart=${dateRange.startDate.toString()}, uiEnd=${dateRange.endDate.toString()}, appliedStart=${startIso}, appliedEnd=${endIso}`;
            this.debugLogger.logInfo(logMessage);

            if (!this.dateColumnTarget || !this.dateColumnName || !this.tableQualifiedName) {
                this.debugLogger.logWarning("No date column available for filtering");
                return;
            }

            if (!this.isValidDateRange(dateRange)) {
                this.debugLogger.logError("Invalid date range provided for filtering");
                return;
            }

            // Create advanced filter for date range using proper schema
            const filter = {
                $schema: "https://powerbi.com/product/schema#advanced",
                target: {
                    table: this.tableQualifiedName,
                    column: this.dateColumnName
                },
                logicalOperator: "And",
                conditions: [
                    {
                        operator: "GreaterThanOrEqual",
                        value: startIso
                    },
                    {
                        operator: "LessThanOrEqual",
                        value: endIso
                    }
                ]
            };

            // Log filter JSON
            this.debugLogger.logInfo(`FilterJSON: ${JSON.stringify(filter)}`);

            // Check if filter is identical to last applied
            if (this.isSameDateRange(dateRange, this.lastAppliedRange)) {
                this.debugLogger.logInfo("Filter is identical to last applied, skipping applyJsonFilter.");
                return;
            }

            // Apply the filter
            host.applyJsonFilter(filter, "general", "filter", FilterAction.merge);

            this.lastAppliedRange = { ...dateRange }; // Store copy
            this.debugLogger.logInfo(`Applied date filter successfully`);
        } catch (error) {
            this.debugLogger.logError(`Error applying date filter: ${error}`);
        }
    }

    /**
     * Clear all applied filters
     * @param host Power BI visual host for clearing filters
     */
    public clearFilters(host: powerbi.extensibility.visual.IVisualHost): void {
        try {
            if (this.lastAppliedRange === null) {
                this.debugLogger.logInfo("No filters to clear.");
                return;
            }

            // Simply apply null to remove all filters
            host.applyJsonFilter(null as any, "general", "filter", FilterAction.remove);

            this.lastAppliedRange = null;
            this.debugLogger.logInfo("Cleared all date filters");
        } catch (error) {
            this.debugLogger.logError(`Error clearing filters: ${error}`);
        }
    }

    /**
     * Validate if date column is available for filtering
     * @param dataView Power BI data view
     * @returns True if date column is available, false otherwise
     */
    public hasDateColumn(dataView: powerbi.DataView): boolean {
        try {
            if (!dataView || !dataView.metadata || !dataView.metadata.columns) {
                return false;
            }

            // Look for date column in the data view
            const dateColumn = dataView.metadata.columns.find(column =>
                column.type && column.type.dateTime
            );

            if (dateColumn && dateColumn.expr) {
                this.dateColumnTarget = dateColumn.expr;
                this.dateColumnName = dateColumn.displayName || "Date";

                // Extract table name from the expression
                if (dateColumn.expr && (dateColumn.expr as any).source) {
                    this.tableQualifiedName = (dateColumn.expr as any).source.entity || "Table";
                }

                return true;
            }

            return false;
        } catch (error) {
            console.error("Error checking for date column:", error);
            return false;
        }
    }

    /**
     * Private method to validate date range
     * @param dateRange The date range to validate
     * @returns True if valid, false otherwise
     */
    private isValidDateRange(dateRange: IDateRange): boolean {
        return dateRange &&
            dateRange.startDate instanceof Date &&
            dateRange.endDate instanceof Date &&
            dateRange.startDate <= dateRange.endDate;
    }

    /**
     * Check if two date ranges are effectively the same
     */
    private isSameDateRange(range1: IDateRange | null, range2: IDateRange | null): boolean {
        if (!range1 || !range2) return false;
        return range1.startDate.getTime() === range2.startDate.getTime() &&
            range1.endDate.getTime() === range2.endDate.getTime() &&
            range1.type === range2.type;
    }

    /**
     * Get the current date column target
     * @returns The current date column target expression
     */
    public getDateColumnTarget(): powerbi.data.ISQExpr | null {
        return this.dateColumnTarget;
    }

    /**
     * Set the date column target manually
     * @param target The date column target expression
     * @param columnName The column name
     * @param tableName The table name
     */
    public setDateColumnTarget(target: powerbi.data.ISQExpr, columnName: string, tableName: string): void {
        this.dateColumnTarget = target;
        this.dateColumnName = columnName;
        this.tableQualifiedName = tableName;
    }
}
