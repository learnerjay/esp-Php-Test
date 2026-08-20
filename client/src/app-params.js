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

/**
 * Application parameters.
 *
 * @since 9.0.0
 */
export default class AppParams {

    /**
     * @param {Record} params
     */
    constructor(params = {}) {
		logger.debug(`>>> Entering constructor(params=${params})`);
        /** @private */
        this.params = params;
		logger.debug(`constructor(params=${params}): this.params → ${this.params}`);
		logger.debug(`<<< Exiting constructor(params=${params})`);
    }

    /**
     * Get a parameter.
     *
     * @param {string} name A parameter.
     * @return {*}
     */
    get(name) {
		logger.debug(`>>> Entering get(name=${name})`);
		logger.debug(`<<< Exiting get(name=${name})`);
        return this.params[name];
    }

    /**
     * Set all parameters.
     *
     * @internal
     * @param {Record} params
     */
    setAll(params) {
		logger.debug(`>>> Entering setAll(params=${params})`);
        this.params = params;
		logger.debug(`<<< Exiting setAll(params=${params})`);
    }

    /**
     * Reload params from the backend.
     */
    async load() {
		logger.debug('>>> Entering load()');
        /** @type {module:app~UserData} */
        const data = await Espo.Ajax.getRequest('App/appParams');
		logger.debug(`load(): data → ${data}`);

        this.params = data;
		logger.debug(`load(): this.params → ${this.params}`);
		logger.debug('<<< Exiting load()');
    }
}
