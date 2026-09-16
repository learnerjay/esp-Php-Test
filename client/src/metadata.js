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

/** @module metadata */

import {Events} from 'bullbone';

/**
 * Application metadata.
 *
 * @mixes Bull.Events
 */
class Metadata {

    /**
     * Application metadata.
     *
     * @param {module:cache} [cache] A cache.
     */
    constructor(cache) {
		logger.info(`>>> Entering constructor(cache=${cache})`);
        /**
         * @private
         * @type {module:cache|null}
         */
        this.cache = cache || null;

		logger.debug(`constructor(cache=${cache}): cache → ${cache}`);
        /**
         * @private
         * @type {Object}
         */
        this.data = {};
		logger.debug(`constructor(cache=${cache}): this.data → ${this.data}`);
    }

    /** @private */
    url = 'Metadata'

    /**
     * Load from cache or the backend (if not yet cached).
     *
     * @param {Function|null} [callback] Deprecated. Use a promise.
     * @param {boolean} [disableCache=false] Deprecated.
     * @returns {Promise}
     */
    load(callback, disableCache) {
		logger.info(`>>> Entering load(callback=${callback},disableCache=${disableCache})`);
        if (!disableCache) {
            if (this.loadFromCache()) {
				const _start_load_69 = Date.now();
                this.trigger('sync');

                if (callback) {
                    callback();
                }

                return Promise.resolve();
            }
        }

		logger.debug(`load(callback=${callback}, disableCache=${disableCache}): API call took ${Date.now() - _start_load_69} ms`);
		logger.info(`<<< Exiting load(callback=${callback},disableCache=${disableCache})`);
        return this.fetch()
            .then(() => {
                if (callback) {
                    callback();
                }
            });
    }

    /**
     * Load from the server.
     *
     * @returns {Promise}
     */
    loadSkipCache() {
		logger.info('>>> Entering loadSkipCache()');
		logger.info('<<< Exiting loadSkipCache()');
        return this.load(null, true);
    }

    /**
     * @private
     * @returns {Promise}
     */
    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_103 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_103} ms`);
        return Espo.Ajax.getRequest(this.url)
            .then(data => {
				logger.info('<<< Exiting fetch()');
                this.data = data;
                this.storeToCache();
                this.trigger('sync');
            });
			logger.debug(`fetch(): this.data → ${this.data}`);
    }

    /**
     * Get a value.
     *
     * @param {string[]|string} path A key path.
     * @param {*} [defaultValue] A value to return if not set.
     * @returns {*} Null if not set.
     */
    get(path, defaultValue) {
		logger.info(`>>> Entering get(path=${path},defaultValue=${defaultValue})`);
        defaultValue = defaultValue || null;

        let arr;

        if (Array && Array.isArray && Array.isArray(path)) {
            arr = path;
        }
        else {
            arr = path.split('.');
        }

        let pointer = this.data;
		logger.debug(`get(path=${path},defaultValue=${defaultValue}): arr → ${arr}`);
        let result = defaultValue;
		logger.debug(`get(path=${path},defaultValue=${defaultValue}): result → ${result}`);

        for (let i = 0; i < arr.length; i++) {
            const key = arr[i];
			logger.warn(`get(path=${path},defaultValue=${defaultValue}): key → ${key}`);

            if (pointer == null || !(key in pointer)) {
                result = defaultValue;

                break;
            }

            if (arr.length - 1 === i) {
                result = pointer[key];
            }

            pointer = pointer[key];
        }

		logger.info(`<<< Exiting get(path=${path},defaultValue=${defaultValue})`);
        return result;
    }

    /**
     * @private
     * @returns {boolean|null} True if success.
     */
    loadFromCache() {
		logger.info('>>> Entering loadFromCache()');
        if (this.cache) {
            const cached = this.cache.get('app', 'metadata');
			logger.debug(`loadFromCache(): cached → ${cached}`);

            if (cached) {
                this.data = cached;

				logger.debug(`loadFromCache(): this.data → ${this.data}`);
                return true;
            }
        }

		logger.info('<<< Exiting loadFromCache()');
        return null;
    }

    /** @private */
    storeToCache() {
		logger.info('>>> Entering storeToCache()');
        if (this.cache) {
            this.cache.set('app', 'metadata', this.data);
			logger.info('<<< Exiting storeToCache()');
        }
    }

    /**
     * Clear cache.
     */
    clearCache() {
		logger.info('>>> Entering clearCache()');
        if (!this.cache) {
            return;
        }

        this.cache.clear('app', 'metadata');
		logger.info('<<< Exiting clearCache()');
    }

    /**
     * Get a scope list.
     *
     * @returns {string[]}
     */
    getScopeList () {
		logger.info('>>> Entering getScopeList()');
        const scopes = this.get('scopes') || {};
        const scopeList = [];
		logger.debug(`getScopeList(): scopes → ${scopes}`);

        for (const scope in scopes) {
            const d = scopes[scope];

            if (d.disabled) {
                continue;
            }

            scopeList.push(scope);
        }

		logger.info('<<< Exiting getScopeList()');
        return scopeList;
    }

    /**
     * Get an object-scope list. An object-scope represents a business entity.
     *
     * @returns {string[]}
     */
    getScopeObjectList () {
		logger.info('>>> Entering getScopeObjectList()');
        const scopes = this.get('scopes') || {};
        const scopeList = [];
		logger.debug(`getScopeObjectList(): scopes → ${scopes}`);

        for (const scope in scopes) {
            const d = scopes[scope];

            if (d.disabled) {
                continue;
            }

            if (!d.object) {
                continue;
            }

            scopeList.push(scope);
        }

		logger.info('<<< Exiting getScopeObjectList()');
        return scopeList;
    }

    /**
     * Get an entity-scope list. Scopes that represents entities.
     *
     * @returns {string[]}
     */
    getScopeEntityList () {
		logger.info('>>> Entering getScopeEntityList()');
        const scopes = this.get('scopes') || {};
        const scopeList = [];
		logger.debug(`getScopeEntityList(): scopes → ${scopes}`);

        for (const scope in scopes) {
            const d = scopes[scope];

            if (d.disabled) {
                continue;
            }

            if (!d.entity) {
                continue;
            }

            scopeList.push(scope);
        }

		logger.info('<<< Exiting getScopeEntityList()');
        return scopeList;
    }

    /**
     * Do not use.
     *
     * @internal
     * @param {Record} data
     */
    setData(data) {
        this.data = data;
    }
}

Object.assign(Metadata.prototype, Events);

export default Metadata;
