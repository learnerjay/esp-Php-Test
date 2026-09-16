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

import SelectRecordsModalView from 'views/modals/select-records';
const logger = console;

export default class SelectForPortalUserModalView extends SelectRecordsModalView {

    /**
     * @param {
     *     module:views/modals/select-records~Options &
     *     {onSkip: function()}
     * } options
     */
    constructor(options) {
        super(options);
		logger.info(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.buttonList.unshift({
            name: 'skip',
            text: this.translate('Proceed w/o Contact', 'labels', 'User'),
            onClick: () => this.actionSkip(),
        });
		logger.info('<<< Exiting setup()');
    }

    actionSkip() {
		logger.info('>>> Entering actionSkip()');
        this.options.onSkip();

        this.close();
		logger.info('<<< Exiting actionSkip()');
    }
}
