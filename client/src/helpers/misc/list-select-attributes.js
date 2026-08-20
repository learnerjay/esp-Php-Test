const logger = console;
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

/** @module helpers/misc/stored-text-search */

export default class {
    /**
     * @param {module:storage} storage
     * @param {string} scope
     * @param {Number} [maxCount]
     */
    constructor(scope, storage, maxCount) {
		logger.debug(`>>> Entering constructor(scope=${scope},storage=${storage},maxCount=${maxCount})`);
        this.scope = scope;
        this.storage = storage;
		logger.debug(`constructor(scope=${scope},storage=${storage},maxCount=${maxCount}): scope → ${scope}`);
		logger.debug(`constructor(scope=${scope},storage=${storage},maxCount=${maxCount}): this.scope → ${this.scope}`);
		logger.debug(`constructor(scope=${scope},storage=${storage},maxCount=${maxCount}): storage → ${storage}`);
        this.key = 'textSearches';
        this.maxCount = maxCount || 100;
        /** @type {string[]|null} */
        this.list = null;
		logger.debug(`constructor(scope=${scope},storage=${storage},maxCount=${maxCount}): this.list → ${this.list}`);
		logger.debug(`<<< Exiting constructor(scope=${scope},storage=${storage},maxCount=${maxCount})`);
    }

    /**
     * Match.
     *
     * @param {string} text
     * @param {Number} [limit]
     * @return {string[]}
     */
    match(text, limit) {
		logger.debug(`>>> Entering match(text=${text},limit=${limit})`);
        text = text.toLowerCase().trim();

		logger.debug(`match(text=${text},limit=${limit}): text → ${text}`);
        const list = this.get();
		logger.debug(`match(text=${text},limit=${limit}): list → ${list}`);
        const matchedList = [];

        for (const item of list) {
            if (item.toLowerCase().startsWith(text)) {
                matchedList.push(item);
            }

            if (limit !== undefined && matchedList.length === limit) {
                break;
            }
        }

		logger.debug(`<<< Exiting match(text=${text},limit=${limit})`);
        return matchedList;
    }

    /**
     * Get stored text filters.
     *
     * @private
     * @return {string[]}
     */
    get() {
		logger.debug('>>> Entering get()');
        if (this.list === null) {
            this.list = this.getFromStorage();
        }

		logger.debug('<<< Exiting get()');
        return this.list;
    }

    /**
     * @private
     * @return {string[]}
     */
    getFromStorage() {
		logger.debug('>>> Entering getFromStorage()');
        /** @var {string[]} */
		logger.debug('<<< Exiting getFromStorage()');
        return this.storage.get(this.key, this.scope) || [];
    }

    /**
     * Store a text filter.
     *
     * @param {string} text
     */
    store(text) {
		logger.debug(`>>> Entering store(text=${text})`);
        text = text.trim();

		logger.debug(`store(text=${text}): text → ${text}`);
        let list = this.getFromStorage();

        const index = list.indexOf(text);

        if (index !== -1) {
            list.splice(index, 1);
        }

        list.unshift(text);

        if (list.length > this.maxCount) {
            list = list.slice(0, this.maxCount);
        }

        this.list = list;
        this.storage.set(this.key, this.scope, list);
		logger.debug(`store(text=${text}): list → ${list}`);
		logger.debug(`<<< Exiting store(text=${text})`);
    }

    /**
     * Remove a text filter.
     *
     * @param {string} text
     */
    remove(text) {
		logger.debug(`>>> Entering remove(text=${text})`);
        text = text.trim();

		logger.debug(`remove(text=${text}): text → ${text}`);
        const list = this.getFromStorage();

        const index = list.indexOf(text);

        if (index === -1) {
            return;
        }

        list.splice(index, 1);

        this.list = list;
        this.storage.set(this.key, this.scope, list);
		logger.debug(`remove(text=${text}): list → ${list}`);
		logger.debug(`<<< Exiting remove(text=${text})`);
    }
}
