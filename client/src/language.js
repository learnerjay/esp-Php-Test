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

/** @module language */

import {Events} from 'bullbone';

/**
 * A language.
 *
 * @mixes Bull.Events
 */
class Language {

    /** @private */
    url = 'I18n'

    /**
     * @class
     * @param {module:cache} [cache] A cache.
     */
    constructor(cache) {
		logger.debug(`>>> Entering constructor(cache=${cache})`);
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
		logger.debug(`constructor(cache=${cache}): this.cache → ${this.cache}`);

        /**
         * A name.
         *
         * @type {string}
         */
        this.name = 'default';
		logger.debug(`constructor(cache=${cache}): this.name → ${this.name}`);
    }

    /**
     * Whether an item is set in language data.
     *
     * @param {string} scope A scope.
     * @param {string} category A category.
     * @param {string} name An item name.
     * @returns {boolean}
     */
    has(name, category, scope) {
		logger.debug(`>>> Entering has(name=${name},category=${category},scope=${scope})`);
        if (scope in this.data) {
            if (category in this.data[scope]) {
                if (name in this.data[scope][category]) {
                    return true;
                }
            }
        }

		logger.debug(`<<< Exiting has(name=${name},category=${category},scope=${scope})`);
        return false;
    }

    /**
     * Get a value set in language data.
     *
     * @param {string} scope A scope.
     * @param {string} category A category.
     * @param {string} name An item name.
     * @returns {*}
     */
    get(scope, category, name) {
		logger.debug(`>>> Entering get(scope=${scope},category=${category},name=${name})`);
        if (scope in this.data) {
            if (category in this.data[scope]) {
                if (name in this.data[scope][category]) {
                    return this.data[scope][category][name];
                }
            }
        }

        if (scope === 'Global') {
		logger.debug(`<<< Exiting get(scope=${scope},category=${category},name=${name})`);
            return name;
        }

        return false;
    }

    /**
     * Translate a label.
     *
     * @param {string} name An item name.
     * @param {string|'messages'|'labels'|'fields'|'links'|'scopeNames'|'scopeNamesPlural'} [category='labels'] A category.
     * @param {string|null} [scope='Global'] A scope.
     * @returns {string}
     */
    translate(name, category, scope) {
		logger.debug(`>>> Entering translate(name=${name},category=${category},scope=${scope})`);
        scope = scope || 'Global';
        category = category || 'labels';
		logger.debug(`translate(name=${name},category=${category},scope=${scope}): scope → ${scope}`);
		logger.debug(`translate(name=${name},category=${category},scope=${scope}): category → ${category}`);

        let res = this.get(scope, category, name);
		logger.debug(`translate(name=${name},category=${category},scope=${scope}): res → ${res}`);

        if (res === false && scope !== 'Global') {
            res = this.get('Global', category, name);
        }

		logger.debug(`<<< Exiting translate(name=${name},category=${category},scope=${scope})`);
        return res;
    }

    /**
     * Translation an option item value.
     *
     * @param {string} value An option value.
     * @param {string} field A field name.
     * @param {string|null} [scope='Global'] A scope.
     * @returns {string}
     */
    translateOption(value, field, scope) {
		logger.debug(`>>> Entering translateOption(value=${value},field=${field},scope=${scope})`);
        const map = this.translate(field, 'options', scope) ?? {};

		logger.debug(`translateOption(value=${value},field=${field},scope=${scope}): map → ${map}`);
		logger.debug(`<<< Exiting translateOption(value=${value},field=${field},scope=${scope})`);
        return map[value] || value;
    }

    /**
     * @private
     */
    loadFromCache(loadDefault) {
		logger.debug(`>>> Entering loadFromCache(loadDefault=${loadDefault})`);
        let name = this.name;

		logger.debug(`loadFromCache(loadDefault=${loadDefault}): name → ${name}`);
        if (loadDefault) {
            name = 'default';
        }

        if (this.cache) {
            const cached = this.cache.get('app', 'language-' + name);
			logger.debug(`loadFromCache(loadDefault=${loadDefault}): cached → ${cached}`);

            if (cached) {
                this.data = cached;

				logger.debug(`loadFromCache(loadDefault=${loadDefault}): this.data → ${this.data}`);
                return true;
            }
        }

		logger.debug(`<<< Exiting loadFromCache(loadDefault=${loadDefault})`);
        return null;
    }

    /**
     * Clear a language cache.
     */
    clearCache() {
		logger.debug('>>> Entering clearCache()');
        if (this.cache) {
            this.cache.clear('app', 'language-' + this.name);
			logger.debug('<<< Exiting clearCache()');
        }
    }

    /**
     * @private
     */
    storeToCache(loadDefault) {
		logger.debug(`>>> Entering storeToCache(loadDefault=${loadDefault})`);
        let name = this.name;

		logger.debug(`storeToCache(loadDefault=${loadDefault}): name → ${name}`);
        if (loadDefault) {
            name = 'default';
        }

        if (this.cache) {
            this.cache.set('app', 'language-' + name, this.data);
			logger.debug(`<<< Exiting storeToCache(loadDefault=${loadDefault})`);
        }
    }

    /**
     * Load data from cache or backend (if not yet cached).
     *
     * @returns {Promise}
     */
    load() {
		logger.debug('>>> Entering load()');
		logger.debug('<<< Exiting load()');
        return this._loadInternal();
    }

    /**
     * @private
     * @param {boolean} [disableCache=false]
     * @param {boolean} [loadDefault=false].
     * @returns {Promise}
     */
    _loadInternal(disableCache, loadDefault) {
		logger.debug(`>>> Entering _loadInternal(disableCache=${disableCache},loadDefault=${loadDefault})`);
        if (!disableCache && this.loadFromCache(loadDefault)) {
            this.trigger('sync');
			const _start__loadInternal = Date.now();

            return Promise.resolve();
        }

		logger.info(`_loadInternal(disableCache=${disableCache}, loadDefault=${loadDefault}): API call took ${Date.now() - _start__loadInternal} ms`);
		logger.debug(`<<< Exiting _loadInternal(disableCache=${disableCache},loadDefault=${loadDefault})`);
        return this.fetch(loadDefault);
    }

    /**
     * Load default-language data from the backend.
     *
     * @returns {Promise}
     */
    loadDefault() {
		logger.debug('>>> Entering loadDefault()');
		logger.debug('<<< Exiting loadDefault()');
        return this._loadInternal(false, true);
    }

    /**
     * Load data from the backend.
     *
     * @returns {Promise}
     */
    loadSkipCache() {
		logger.debug('>>> Entering loadSkipCache()');
		logger.debug('<<< Exiting loadSkipCache()');
        return this._loadInternal(true);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Load default-language data from the backend.
     *
     * @returns {Promise}
     */
    loadDefaultSkipCache() {
		logger.debug('>>> Entering loadDefaultSkipCache()');
		logger.debug('<<< Exiting loadDefaultSkipCache()');
        return this._loadInternal(true, true);
    }

    /**
     * @private
     * @param {boolean} loadDefault
     * @returns {Promise}
     */
    fetch(loadDefault) {
		logger.debug(`>>> Entering fetch(loadDefault=${loadDefault})`);
		logger.info(`fetch(loadDefault=${loadDefault}): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug(`<<< Exiting fetch(loadDefault=${loadDefault})`);
        return Espo.Ajax.getRequest(this.url, {default: loadDefault}).then(data => {
            this.data = data;

            this.storeToCache(loadDefault);
            this.trigger('sync');
        });
		logger.debug(`fetch(loadDefault=${loadDefault}): this.data → ${this.data}`);
    }

    /**
     * Sort a field list by a translated name.
     *
     * @param {string} scope An entity type.
     * @param {string[]} fieldList A field list.
     * @returns {string[]}
     */
    sortFieldList(scope, fieldList) {
		logger.debug(`>>> Entering sortFieldList(scope=${scope},fieldList=${fieldList})`);
		logger.debug(`<<< Exiting sortFieldList(scope=${scope},fieldList=${fieldList})`);
        return fieldList.sort((v1, v2) => {
            return this.translate(v1, 'fields', scope)
                .localeCompare(this.translate(v2, 'fields', scope));
        });
    }

    /**
     * Sort an entity type list by a translated name.
     *
     * @param {string[]} entityList An entity type list.
     * @param {boolean} [plural=false] Use a plural label.
     * @returns {string[]}
     */
    sortEntityList(entityList, plural) {
		logger.debug(`>>> Entering sortEntityList(entityList=${entityList},plural=${plural})`);
        let category = 'scopeNames';

		logger.debug(`sortEntityList(entityList=${entityList},plural=${plural}): category → ${category}`);
        if (plural) {
            category += 'Plural';
        }

		logger.debug(`<<< Exiting sortEntityList(entityList=${entityList},plural=${plural})`);
        return entityList.sort((v1, v2) => {
            return this.translate(v1, category)
                .localeCompare(this.translate(v2, category));
        });
    }

    /**
     * Get a value by a path.
     *
     * @param {string[]|string} path A path.
     * @returns {*}
     */
    translatePath(path) {
		logger.debug(`>>> Entering translatePath(path=${path})`);
        if (typeof path === 'string' || path instanceof String) {
            path = path.split('.');
        }

		logger.debug(`translatePath(path=${path}): path → ${path}`);
        let pointer = this.data;

        path.forEach(key => {
            if (key in pointer) {
                pointer = pointer[key];
            }
        });

		logger.debug(`<<< Exiting translatePath(path=${path})`);
        return pointer;
    }

    /**
     * Do not use.
     *
     * @param {string} [scope]
     * @param {Record} [data]
     * @internal
     */
    setScopeData(scope, data) {
		logger.debug(`>>> Entering setScopeData(scope=${scope},data=${data})`);
        this.data[scope] = data;
		logger.debug(`<<< Exiting setScopeData(scope=${scope},data=${data})`);
    }
}

Object.assign(Language.prototype, Events);

export default Language;
