/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

import {inject} from 'di';
import Storage from 'storage';
import Utils from 'utils';
const logger = console;

/**
 * @typedef {Object} ColumnWidth
 * @property {number} value A value.
 * @property {'px'|'%'} unit A unit.
 */

class ListSettingsHelper {

    /**
     * @private
     * @type {Storage}
     */
    @inject(Storage)
    storage

    /**
     * @private
     * @type {boolean}
     */
    useStorage

    /**
     * Note: Do not change the signature for the first 3 parameters.
     * @internal
     *
     * @param {string} entityType
     * @param {string} key A key used for storage.
     * @param {string} userId
     * @param {{useStorage?: boolean}} options
     */
    constructor(entityType, key, userId, options = {}) {
		logger.debug(`>>> Entering constructor(entityType=${entityType},key=${key},userId=${userId},options=${options})`);
        /** @private */
        this.layoutColumnsKey = `${key}-${entityType}-${userId}`;

		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.layoutColumnsKey → ${this.layoutColumnsKey}`);
        /**
         * @private
         * @type {Object.<string, boolean>}
         */
        this.hiddenColumnMapCache = undefined;

		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.hiddenColumnMapCache → ${this.hiddenColumnMapCache}`);
        /**
         * @private
         * @type {Object.<string, ColumnWidth>}
         */
        this.columnWidthMapCache = undefined;

		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.columnWidthMapCache → ${this.columnWidthMapCache}`);
        /**
         * @private
         * @type {boolean|undefined}
         */
        this.columnResize = undefined;

		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.columnResize → ${this.columnResize}`);
        /**
         * @private
         * @type {function()[]}
         */
        this.columnWidthChangeFunctions = [];

		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.columnWidthChangeFunctions → ${this.columnWidthChangeFunctions}`);
        this.useStorage = options.useStorage ?? true;
		logger.debug(`constructor(entityType=${entityType},key=${key},userId=${userId},options=${options}): this.useStorage → ${this.useStorage}`);
    }

    /**
     * @private
     * @param {string} key
     * @return {*}
     */
    getStored(key) {
		logger.debug(`>>> Entering getStored(key=${key})`);
        if (this.useStorage) {
		logger.debug(`<<< Exiting getStored(key=${key})`);
            return this.storage.get(key, this.layoutColumnsKey);
        }

        return null;
    }

    /**
     * @private
     * @param {string} key
     * @param {*} value
     */
    store(key, value) {
		logger.debug(`>>> Entering store(key=${key},value=${value})`);
        if (this.useStorage) {
            this.storage.set(key, this.layoutColumnsKey, value);
			logger.debug(`<<< Exiting store(key=${key},value=${value})`);
        }
    }

    /**
     * @private
     * @param {string} key
     */
    clearStored(key) {
		logger.debug(`>>> Entering clearStored(key=${key})`);
        if (this.useStorage) {
            this.storage.clear(key, this.layoutColumnsKey);
			logger.debug(`<<< Exiting clearStored(key=${key})`);
        }
    }

    /**
     * Get a stored hidden column map.
     *
     * @return {Object.<string, boolean>}
     */
    getHiddenColumnMap() {
		logger.debug('>>> Entering getHiddenColumnMap()');
        if (this.hiddenColumnMapCache) {
            return this.hiddenColumnMapCache;
        }

        this.hiddenColumnMapCache = /** @type {Object} */
            this.getStored('listHiddenColumns') ?? {};
			logger.debug(`getHiddenColumnMap(): this.hiddenColumnMapCache → ${this.hiddenColumnMapCache}`);

		logger.debug('<<< Exiting getHiddenColumnMap()');
        return this.hiddenColumnMapCache;
    }

    /**
     * Is a column hidden.
     *
     * @param {string} name A name.
     * @param {boolean} [hidden] Is hidden by default.
     * @return {boolean}
     * @since 9.0.0
     */
    isColumnHidden(name, hidden) {
		logger.debug(`>>> Entering isColumnHidden(name=${name},hidden=${hidden})`);
        const hiddenMap = this.getHiddenColumnMap();

		logger.debug(`isColumnHidden(name=${name},hidden=${hidden}): hiddenMap → ${hiddenMap}`);
        if (hiddenMap[name]) {
            return true;
        }

        if (!hidden) {
            return false;
        }

        if (!(name in hiddenMap)) {
		logger.debug(`<<< Exiting isColumnHidden(name=${name},hidden=${hidden})`);
            return true;
        }

        return hiddenMap[name];
    }

    /**
     * Is column resize enabled.
     *
     * @return {boolean}
     * @since 9.0.0
     */
    getColumnResize() {
		logger.debug('>>> Entering getColumnResize()');
        if (this.columnResize === undefined) {
            this.columnResize = this.getStored('listColumnResize') ?? false;
        }

		logger.debug('<<< Exiting getColumnResize()');
        return this.columnResize;
    }

    /**
     * Store column width editable.
     *
     * @param {boolean} columnResize
     */
    storeColumnResize(columnResize) {
		logger.debug(`>>> Entering storeColumnResize(columnResize=${columnResize})`);
        this.columnResize = columnResize;

		logger.debug(`storeColumnResize(columnResize=${columnResize}): columnResize → ${columnResize}`);
		logger.debug(`storeColumnResize(columnResize=${columnResize}): this.columnResize → ${this.columnResize}`);
        this.store('listColumnResize', columnResize);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Clear column width editable.
     */
    clearColumnResize() {
		logger.debug('>>> Entering clearColumnResize()');
        this.columnResize = undefined;

        this.clearStored('listColumnResize');
		logger.debug(`clearColumnResize(): this.columnResize → ${this.columnResize}`);
    }

    /**
     * Store a hidden column map.
     *
     * @param {Object.<string, boolean>} map
     */
    storeHiddenColumnMap(map) {
		logger.debug(`>>> Entering storeHiddenColumnMap(map=${map})`);
        this.hiddenColumnMapCache = Utils.cloneDeep(map);

        this.store('listHiddenColumns', map);
		logger.debug(`<<< Exiting storeHiddenColumnMap(map=${map})`);
    }

    /**
     * Clear a hidden column map in the storage.
     */
    clearHiddenColumnMap() {
		logger.debug('>>> Entering clearHiddenColumnMap()');
        this.hiddenColumnMapCache = undefined;

        this.clearStored('listHiddenColumns');
		logger.debug(`clearHiddenColumnMap(): this.hiddenColumnMapCache → ${this.hiddenColumnMapCache}`);
    }

    /**
     * Get a stored column width map.
     *
     * @return {Object.<string, ColumnWidth>}
     */
    getColumnWidthMap() {
		logger.debug('>>> Entering getColumnWidthMap()');
        if (this.columnWidthMapCache) {
            return this.columnWidthMapCache;
        }

        this.columnWidthMapCache = /** @type {Object} */
            this.getStored('listColumnsWidths') ?? {};
			logger.debug(`getColumnWidthMap(): this.columnWidthMapCache → ${this.columnWidthMapCache}`);

		logger.debug('<<< Exiting getColumnWidthMap()');
        return this.columnWidthMapCache;
    }

    /**
     * Store a column width map.
     *
     * @param {Object.<string, ColumnWidth>} map
     */
    storeColumnWidthMap(map) {
		logger.debug(`>>> Entering storeColumnWidthMap(map=${map})`);
        this.columnWidthMapCache = Utils.cloneDeep(map);

        this.store('listColumnsWidths', map);
		logger.debug(`<<< Exiting storeColumnWidthMap(map=${map})`);
    }

    /**
     * Clear a column width map in the storage.
     */
    clearColumnWidthMap() {
		logger.debug('>>> Entering clearColumnWidthMap()');
        this.columnWidthMapCache = undefined;

        this.clearStored('listColumnsWidths');
		logger.debug(`clearColumnWidthMap(): this.columnWidthMapCache → ${this.columnWidthMapCache}`);
    }

    /**
     * Set a column width.
     *
     * @param {string} name A column name.
     * @param {ColumnWidth} width Width data.
     */
    storeColumnWidth(name, width) {
		logger.debug(`>>> Entering storeColumnWidth(name=${name},width=${width})`);
        if (!this.columnWidthMapCache) {
            this.columnWidthMapCache = {};
        }

		logger.debug(`storeColumnWidth(name=${name},width=${width}): this.columnWidthMapCache → ${this.columnWidthMapCache}`);
        this.columnWidthMapCache[name] = width;

        this.storeColumnWidthMap(this.columnWidthMapCache);

        for (const handler of this.columnWidthChangeFunctions) {
            handler();
			logger.debug(`<<< Exiting storeColumnWidth(name=${name},width=${width})`);
        }
    }

    /**
     * Subscribe to a column width change.
     *
     * @param {function()} handler A handler.
     */
    subscribeToColumnWidthChange(handler) {
		logger.debug(`>>> Entering subscribeToColumnWidthChange(handler=${handler})`);
        this.columnWidthChangeFunctions.push(handler);
		logger.debug(`<<< Exiting subscribeToColumnWidthChange(handler=${handler})`);
    }

    /**
     * Unsubscribe from a column width change.
     *
     * @param {function()} handler A handler.
     */
    unsubscribeFromColumnWidthChange(handler) {
		logger.debug(`>>> Entering unsubscribeFromColumnWidthChange(handler=${handler})`);
        const index = this.columnWidthChangeFunctions.findIndex(it => handler === it);

        if (!~index) {
            return;
        }

        this.columnWidthChangeFunctions.splice(index, 1);
		logger.debug(`<<< Exiting unsubscribeFromColumnWidthChange(handler=${handler})`);
    }
}

export default ListSettingsHelper;
