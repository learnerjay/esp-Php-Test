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

/** @module cache */

/**
 * Cache for source and resource files.
 */
class Cache {

    /**
     * @param {Number} [cacheTimestamp] A cache timestamp.
     */
    constructor(cacheTimestamp) {
		logger.debug(`>>> Entering constructor(cacheTimestamp=${cacheTimestamp})`);
        this.basePrefix = this.prefix;

        if (cacheTimestamp) {
			logger.debug(`constructor(cacheTimestamp=${cacheTimestamp}): this.basePrefix → ${this.basePrefix}`);
            this.prefix =  this.basePrefix + '-' + cacheTimestamp;
        }

		logger.debug(`constructor(cacheTimestamp=${cacheTimestamp}): this.prefix → ${this.prefix}`);
        if (!this.get('app', 'timestamp')) {
            this.storeTimestamp();
			logger.debug(`<<< Exiting constructor(cacheTimestamp=${cacheTimestamp})`);
        }
    }

    /** @private */
    prefix = 'cache'

    /**
     * Handle actuality. Clears cache if not actual.
     *
     * @param {Number} cacheTimestamp A cache timestamp.
     */
    handleActuality(cacheTimestamp) {
		logger.debug(`>>> Entering handleActuality(cacheTimestamp=${cacheTimestamp})`);
        const storedTimestamp = this.getCacheTimestamp();

		logger.debug(`handleActuality(cacheTimestamp=${cacheTimestamp}): storedTimestamp → ${storedTimestamp}`);
        if (storedTimestamp) {
            if (storedTimestamp !== cacheTimestamp) {
                this.clear();
                this.set('app', 'cacheTimestamp', cacheTimestamp);
                this.storeTimestamp();
            }

            return;
        }

        this.clear();
        this.set('app', 'cacheTimestamp', cacheTimestamp);
        this.storeTimestamp();
		logger.debug(`<<< Exiting handleActuality(cacheTimestamp=${cacheTimestamp})`);
    }

    /**
     * Get a cache timestamp.
     *
     * @returns {number}
     */
    getCacheTimestamp() {
		logger.debug('>>> Entering getCacheTimestamp()');
		logger.debug('<<< Exiting getCacheTimestamp()');
        return parseInt(this.get('app', 'cacheTimestamp') || 0);
    }

    /**
     * @todo Revise whether is needed.
     */
    storeTimestamp() {
		logger.debug('>>> Entering storeTimestamp()');
        const frontendCacheTimestamp = Date.now();

		logger.debug(`storeTimestamp(): frontendCacheTimestamp → ${frontendCacheTimestamp}`);
        this.set('app', 'timestamp', frontendCacheTimestamp);
		logger.debug('<<< Exiting storeTimestamp()');
    }

    /**
     * @private
     * @param {string} type
     * @returns {string}
     */
    composeFullPrefix(type) {
		logger.debug(`>>> Entering composeFullPrefix(type=${type})`);
		logger.debug(`<<< Exiting composeFullPrefix(type=${type})`);
        return this.prefix + '-' + type;
    }

    /**
     * @private
     * @param {string} type
     * @param {string} name
     * @returns {string}
     */
    composeKey(type, name) {
		logger.debug(`>>> Entering composeKey(type=${type},name=${name})`);
		logger.debug(`<<< Exiting composeKey(type=${type},name=${name})`);
        return this.composeFullPrefix(type) + '-' + name;
    }

    /**
     * @private
     * @param {string} type
     */
    checkType(type) {
		logger.debug(`>>> Entering checkType(type=${type})`);
        if (typeof type === 'undefined' && toString.call(type) !== '[object String]') {
			logger.debug(`<<< Exiting checkType(type=${type})`);
            throw new TypeError("Bad type \"" + type + "\" passed to Cache().");
        }
    }

    /**
     * Get a stored value.
     *
     * @param {string} type A type/category.
     * @param {string} name A name.
     * @returns {string|null} Null if no stored value.
     */
    get(type, name) {
		logger.debug(`>>> Entering get(type=${type},name=${name})`);
        this.checkType(type);

        const key = this.composeKey(type, name);
		logger.warn(`get(type=${type},name=${name}): key → ${key}`);

        let stored;

        try {
            stored = localStorage.getItem(key);
        }
        catch (error) {
			logger.debug(`get(type=${type},name=${name}): stored → ${stored}`);
            console.error(error);

            return null;
        }

        if (stored) {
            let result = stored;
			logger.debug(`get(type=${type},name=${name}): result → ${result}`);

            if (stored.length > 9 && stored.substring(0, 9) === '__JSON__:') {
                const jsonString = stored.slice(9);
				logger.debug(`get(type=${type},name=${name}): jsonString → ${jsonString}`);

                try {
                    result = JSON.parse(jsonString);
                }
                catch (error) {
					logger.error(`Exception in get(type=${type},name=${name}): ${error.message}`, error);
                    result = stored;
                }
            }

		logger.debug(`<<< Exiting get(type=${type},name=${name})`);
            return result;
        }

        return null;
    }

    /**
     * Store a value.
     *
     * @param {string} type A type/category.
     * @param {string} name A name.
     * @param {any} value A value.
     */
    set(type, name, value) {
		logger.debug(`>>> Entering set(type=${type},name=${name},value=${value})`);
        this.checkType(type);

        const key = this.composeKey(type, name);
		logger.warn(`set(type=${type},name=${name},value=${value}): key → ${key}`);

        if (value instanceof Object || Array.isArray(value)) {
            value = '__JSON__:' + JSON.stringify(value);
        }

		logger.debug(`set(type=${type},name=${name},value=${value}): value → ${value}`);
        try {
            localStorage.setItem(key, value);
        }
        catch (error) {
            console.log('Local storage limit exceeded.');
			logger.debug(`<<< Exiting set(type=${type},name=${name},value=${value})`);
        }
    }

    /**
     * Clear a stored value.
     *
     * @param {string} [type] A type/category.
     * @param {string} [name] A name.
     */
    clear(type, name) {
		logger.debug(`>>> Entering clear(type=${type},name=${name})`);
        let reText;

        if (typeof type !== 'undefined') {
            if (typeof name === 'undefined') {
                reText = '^' + this.composeFullPrefix(type);
            }
            else {
                reText = '^' + this.composeKey(type, name);
            }
        }
        else {
            reText = '^' + this.basePrefix + '-';
        }

		logger.debug(`clear(type=${type},name=${name}): reText → ${reText}`);
        const re = new RegExp(reText);

		logger.debug(`clear(type=${type},name=${name}): re → ${re}`);
        for (const i in localStorage) {
            if (re.test(i)) {
                delete localStorage[i];
				logger.debug(`<<< Exiting clear(type=${type},name=${name})`);
            }
        }
    }
}

export default Cache;
