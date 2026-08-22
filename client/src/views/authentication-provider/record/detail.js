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

import DetailRecordView from 'views/record/detail';
import Helper from 'helpers/misc/authentication-provider';
const logger = console;

export default class extends DetailRecordView {

    editModeDisabled = true

    /**
     * @private
     * @type {Helper}
     */
    helper

    hasModifyDetailLayout = true

    setup() {
		logger.debug('>>> Entering setup()');
        this.helper = new Helper(this);

        super.setup();
		logger.debug('<<< Exiting setup()');
    }

    setupDynamicBehavior() {
		logger.debug('>>> Entering setupDynamicBehavior()');
        this.dynamicLogicDefs = this.helper.setupMethods();

        super.setupDynamicBehavior();

        this.helper.setupPanelsVisibility(() => {
            this.processDynamicLogic();
        });
		logger.debug('<<< Exiting setupDynamicBehavior()');
    }

    // noinspection JSUnusedGlobalSymbols
    modifyDetailLayout(layout) {
		logger.debug(`>>> Entering modifyDetailLayout(layout=${layout})`);
        this.helper.modifyDetailLayout(layout);
		logger.debug(`<<< Exiting modifyDetailLayout(layout=${layout})`);
    }
}
