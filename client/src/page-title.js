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

/** @module page-title */

import $ from 'jquery';
const logger = console;

/**
 * A page-title util.
 */
class PageTitle {

    /**
     * @class
     * @param {module:models/settings} config A config.
     */
    constructor(config) {
	logger.debug(`>>> Entering constructor(config=${config})`);

        /**
         * @private
         * @type {boolean}
         */
        this.displayNotificationNumber = config.get('newNotificationCountInTitle') || false;

        /**
         * @private
         * @type {string}
         */
        this.title = $('head title').text() || '';

        /**
         * @private
         * @type {number}
         */
        this.notificationNumber = 0;
		logger.debug(`constructor(config=${config}): this.notificationNumber → ${this.notificationNumber}`);
		logger.debug(`<<< Exiting constructor(config=${config})`);
    }

    /**
     * Set a title.
     *
     * @param {string} title A title.
     */
    setTitle(title) {
		logger.debug(`>>> Entering setTitle(title=${title})`);
        this.title = title;

		logger.debug(`setTitle(title=${title}): title → ${title}`);
        this.update();
		logger.debug(`<<< Exiting setTitle(title=${title})`);
    }

    /**
     * Set a notification number.
     *
     * @param {number} notificationNumber A number.
     */
    setNotificationNumber(notificationNumber) {
		logger.debug(`>>> Entering setNotificationNumber(notificationNumber=${notificationNumber})`);
        this.notificationNumber = notificationNumber;

		logger.debug(`setNotificationNumber(notificationNumber=${notificationNumber}): notificationNumber → ${notificationNumber}`);
		logger.debug(`setNotificationNumber(notificationNumber=${notificationNumber}): this.notificationNumber → ${this.notificationNumber}`);
        if (this.displayNotificationNumber) {
            this.update();
			logger.debug(`<<< Exiting setNotificationNumber(notificationNumber=${notificationNumber})`);
        }
    }

    /**
     * Update a page title.
     */
    update() {
		logger.debug('>>> Entering update()');
        let value = '';

		logger.debug(`update(): value → ${value}`);
        if (this.displayNotificationNumber && this.notificationNumber) {
            value = '(' + this.notificationNumber.toString() + ')';

            if (this.title) {
                value += ' ';
            }
        }

        value += this.title;

        $('head title').text(value);
		logger.debug('<<< Exiting update()');
    }
}

export default PageTitle;
