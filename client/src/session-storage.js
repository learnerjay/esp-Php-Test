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

/** @module session-storage */

/**
 * A session storage. Cleared when a page session ends.
 */
class SessionStorage {

    /** @private */
    storageObject = sessionStorage

    /**
     * Get a value.
     *
     * @param {string} name A name.
     * @returns {*} Null if not set.
     */
    get(name) {
		logger.debug(`>>> Entering get(name=${name})`);
        let stored;

        try {
            stored = this.storageObject.getItem(name);
        }
        catch (error) {
			logger.debug(`get(name=${name}): stored → ${stored}`);
            console.error(error);

            return null;
        }

        if (stored) {
            let result = stored;
			logger.debug(`get(name=${name}): result → ${result}`);

            if (stored.length > 9 && stored.substring(0, 9) === '__JSON__:') {
                const jsonString = stored.slice(9);
				logger.debug(`get(name=${name}): jsonString → ${jsonString}`);

                try {
                    result = JSON.parse(jsonString);
                }
                catch (error) {
					logger.error(`Exception in get(name=${name}): ${error.message}`, error);
                    result = stored;
                }
            }

		logger.debug(`<<< Exiting get(name=${name})`);
            return result;
        }

        return null;
    }

    /**
     * Set (store) a value.
     *
     * @param {string} name A name.
     * @param {*} value A value.
     */
    set(name, value) {
		logger.debug(`>>> Entering set(name=${name},value=${value})`);
        if (value === null) {
            this.clear(name);

            return;
        }

        if (
            value instanceof Object ||
            Array.isArray(value) ||
            value === true ||
            value === false ||
            typeof value === 'number'
        ) {
            value = '__JSON__:' + JSON.stringify(value);
        }

		logger.debug(`set(name=${name},value=${value}): value → ${value}`);
        try {
            this.storageObject.setItem(name, value);
        }
        catch (error) {
            console.error(error);
        }
		logger.debug(`<<< Exiting set(name=${name},value=${value})`);
    }

    /**
     * Has a value.
     *
     * @param {string} name A name.
     * @returns {boolean}
     */
    has(name) {
		logger.debug(`>>> Entering has(name=${name})`);
		logger.debug(`<<< Exiting has(name=${name})`);
        return this.storageObject.getItem(name) !== null;
    }

    /**
     * Clear a value.
     *
     * @param {string} name A name.
     */
    clear(name) {
		logger.debug(`>>> Entering clear(name=${name})`);
        for (const i in this.storageObject) {
            if (i === name) {
                delete this.storageObject[i];
				logger.debug(`<<< Exiting clear(name=${name})`);
            }
        }
    }
}

export default SessionStorage;
