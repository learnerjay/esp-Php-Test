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

/** @module layout-manager */

import {Events} from 'bullbone';

/**
 * A layout manager.
 *
 * @mixes Bull.Events
 */
class LayoutManager {

    /**
     * @param {module:cache|null} [cache] A cache.
     * @param {string} [applicationId] An application ID.
     * @param {string} [userId] A user ID.
     */
    constructor(cache, applicationId, userId) {
	logger.info(`>>> Entering constructor(cache=${cache},applicationId=${applicationId},userId=${userId})`);

        /**
         * @private
         * @type {module:cache|null}
         */
        this.cache = cache || null;

		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): cache → ${cache}`);
        /**
         * @private
         * @type {string}
         */
        this.applicationId = applicationId || 'espocrm';
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.cache → ${this.cache}`);
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): applicationId → ${applicationId}`);

        /**
         * @private
         * @type {string|null}
         */
        this.userId = userId || null;
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.applicationId → ${this.applicationId}`);
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): userId → ${userId}`);

        /**
         * @private
         * @type {Object}
         */
        this.data = {};
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.userId → ${this.userId}`);
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.data → ${this.data}`);

        /** @private */
        this.ajax = Espo.Ajax;

		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.ajax → ${this.ajax}`);
        /**
         * @private
         * @type {Object.<string, module:ajax~AjaxPromise>}
         */
        this.fetchPromises = {};
		logger.debug(`constructor(cache=${cache},applicationId=${applicationId},userId=${userId}): this.fetchPromises → ${this.fetchPromises}`);
    }

    /**
     * Set a user ID. To be used for the cache purpose.
     *
     * @param {string} userId A user ID.
     * @internal
     * @todo Throw an exception if already set.
     */
    setUserId(userId) {
		logger.info(`>>> Entering setUserId(userId=${userId})`);
        this.userId = userId
		logger.debug(`setUserId(userId=${userId}): this.userId → ${this.userId}`);
    }

    /**
     * @private
     * @param {string} scope
     * @param {string} type
     * @returns {string}
     */
    getKey(scope, type) {
		logger.info(`>>> Entering getKey(scope=${scope},type=${type})`);
        if (this.userId) {
            return `${this.applicationId}-${this.userId}-${scope}-${type}`;
        }

		logger.info(`<<< Exiting getKey(scope=${scope},type=${type})`);
        return `${this.applicationId}-${scope}-${type}`;
    }

    /**
     * @private
     * @param {string} scope
     * @param {string} type
     * @param {string} [setId]
     * @returns {string}
     */
    getUrl(scope, type, setId) {
		logger.info(`>>> Entering getUrl(scope=${scope},type=${type},setId=${setId})`);
        let url = `${scope}/layout/${type}`;

        if (setId) {
            url += `/${setId}`;
        }

        return url;
    }

    /**
     * @callback module:layout-manager~getCallback
     *
     * @param {*} layout A layout.
     */

    /**
     * Get a layout.
     *
     * @param {string} scope A scope (entity type).
     * @param {string} type A layout type (name).
     * @param {module:layout-manager~getCallback} callback
     * @param {boolean} [cache=true] Use cache.
     */
    get(scope, type, callback, cache) {
		logger.info(`>>> Entering get(scope=${scope},type=${type},callback=${callback},cache=${cache})`);
        if (typeof cache === 'undefined') {
            cache = true;
        }

        if (!callback) {
            callback = () => {};
        }

		logger.debug(`get(scope=${scope},type=${type},callback=${callback},cache=${cache}): callback → ${callback}`);
        const key = this.getKey(scope, type);
		logger.warn(`get(scope=${scope},type=${type},callback=${callback},cache=${cache}): key → ${key}`);

        if (cache && key in this.data) {
            callback(this.data[key]);

            return;
        }

        if (this.cache && cache) {
            const cached = this.cache.get('app-layout', key);
			logger.debug(`get(scope=${scope},type=${type},callback=${callback},cache=${cache}): cached → ${cached}`);

            if (cached) {
                callback(cached);

                this.data[key] = cached;

                return;
            }
        }

        if (key in this.fetchPromises) {
            this.fetchPromises[key].then(layout => callback(layout));

            return;
        }

        this.fetchPromises[key] = this.ajax.getRequest(this.getUrl(scope, type))
            .then(layout => {
                callback(layout);

                this.data[key] = layout;

                if (this.cache) {
                    this.cache.set('app-layout', key, layout);
                }

                return layout;
            })
            .finally(() => delete this.fetchPromises[key]);
    }

    /**
     * Get an original layout.
     *
     * @param {string} scope A scope (entity type).
     * @param {string} type A layout type (name).
     * @param {string} [setId]
     * @param {module:layout-manager~getCallback} callback
     */
    getOriginal(scope, type, setId, callback) {
		logger.info(`>>> Entering getOriginal(scope=${scope},type=${type},setId=${setId},callback=${callback})`);
        let url = 'Layout/action/getOriginal?scope='+scope+'&name='+type;

		logger.debug(`getOriginal(scope=${scope},type=${type},setId=${setId},callback=${callback}): url → ${url}`);
        if (setId) {
            url += '&setId=' + setId;
        }

        Espo.Ajax.getRequest(url)
            .then(layout => {
                if (typeof callback === 'function') {
                    callback(layout);
					logger.info(`<<< Exiting getOriginal(scope=${scope},type=${type},setId=${setId},callback=${callback})`);
                }
            });
    }

    /**
     * Store and set a layout.
     *
     * @param {string} scope A scope (entity type).
     * @param {string} type A type (name).
     * @param {*} layout A layout.
     * @param {Function} callback A callback.
     * @param {string} [setId] A set ID.
     * @returns {Promise}
     */
    set(scope, type, layout, callback, setId) {
		logger.info(`>>> Entering set(scope=${scope},type=${type},layout=${layout},callback=${callback},setId=${setId})`);
		logger.info(`<<< Exiting set(scope=${scope},type=${type},layout=${layout},callback=${callback},setId=${setId})`);
        return Espo.Ajax.putRequest(this.getUrl(scope, type, setId), layout)
            .then(() => {
                const key = this.getKey(scope, type);

                if (this.cache && key) {
                    this.cache.clear('app-layout', key);
                }

                delete this.data[key];

                this.trigger('sync');

                if (typeof callback === 'function') {
                    callback();
                }
            });
    }

    /**
     * Reset a layout to default.
     *
     * @param {string} scope A scope (entity type).
     * @param {string} type A type (name).
     * @param {Function} callback A callback.
     * @param {string} [setId] A set ID.
     */
    resetToDefault(scope, type, callback, setId) {
		logger.info(`>>> Entering resetToDefault(scope=${scope},type=${type},callback=${callback},setId=${setId})`);
        Espo.Ajax
            .postRequest('Layout/action/resetToDefault', {
                scope: scope,
                name: type,
                setId: setId,
            })
            .then(() => {
                const key = this.getKey(scope, type);
				logger.warn(`resetToDefault(scope=${scope},type=${type},callback=${callback},setId=${setId}): key → ${key}`);

                if (this.cache) {
                    this.cache.clear('app-layout', key);
                }

                delete this.data[key];

                this.trigger('sync');

                if (typeof callback === 'function') {
                    callback();
					logger.info(`<<< Exiting resetToDefault(scope=${scope},type=${type},callback=${callback},setId=${setId})`);
                }
            });
    }

    /**
     * Clear loaded data.
     */
    clearLoadedData() {
		logger.info('>>> Entering clearLoadedData()');
        this.data = {};
		logger.info('<<< Exiting clearLoadedData()');
    }
}

Object.assign(LayoutManager.prototype, Events);

export default LayoutManager;
