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

import $ from 'jquery';
const logger = console;

/**
 * A timepicker.
 */
class Timepicker {

    /**
     * @param {HTMLElement} element
     * @param {{
     *     step: number,
     *     timeFormat: string,
     *     scrollDefaultNow?: boolean,
     * }} options
     */
    constructor(element, options) {
		logger.debug(`>>> Entering constructor(element=${element},options=${options})`);
        /**
         * @private
         */
        this.$element = $(element);

		logger.debug(`<<< Exiting constructor(element=${element},options=${options})`);
        const modalBodyElement = element.closest('.modal-body');

        this.$element.timepicker({
            step: options.step,
            timeFormat: options.timeFormat,
            appendTo: modalBodyElement ? $(modalBodyElement) : 'body',
            scrollDefaultNow: options.scrollDefaultNow || false,
        });
    }

    /**
     * Set the min time.
     *
     * @param {string|null} minTime
     */
    setMinTime(minTime) {
		logger.debug(`>>> Entering setMinTime(minTime=${minTime})`);
        this.$element.timepicker('option', 'minTime', minTime);
		logger.debug(`<<< Exiting setMinTime(minTime=${minTime})`);
    }

    /**
     * Set the max time.
     *
     * @param {string|null} maxTime
     */
    setMaxTime(maxTime) {
		logger.debug(`>>> Entering setMaxTime(maxTime=${maxTime})`);
        this.$element.timepicker('option', 'maxTime', maxTime);
		logger.debug(`<<< Exiting setMaxTime(maxTime=${maxTime})`);
    }

    /**
     * Add a 'change' event listener.
     *
     * @param {function} callback
     */
    addChangeEventListener(callback) {
		logger.debug(`>>> Entering addChangeEventListener(callback=${callback})`);
        this.$element.on('change', callback);
		logger.debug(`<<< Exiting addChangeEventListener(callback=${callback})`);
    }

    /**
     * Show.
     */
    show() {
		logger.debug('>>> Entering show()');
        this.$element.timepicker('show');
		logger.debug('<<< Exiting show()');
    }

    /**
     * Destroy.
     */
    destroy() {
		logger.debug('>>> Entering destroy()');
        if (!this.$element[0]) {
            return;
        }

        this.$element.timepicker('remove');
		logger.debug('<<< Exiting destroy()');
    }
}

export default Timepicker;
