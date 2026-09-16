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

import ListView from 'views/list';
const logger = console;

class EmailAccountListView extends ListView {

    keepCurrentRootUrl = true

    setup() {
		logger.info('>>> Entering setup()');
        this.options.params = this.options.params || {};
        const params = this.options.params || {};

        this.userId = params.userId;

		logger.debug(`setup(): this.userId → ${this.userId}`);
        super.setup();

        if (this.userId) {
            this.collection.where = [{
                type: 'equals',
                field: 'assignedUserId',
                value: params.userId,
            }];
				logger.info('<<< Exiting setup()');
        }
    }

    setupSearchPanel() {
		logger.info('>>> Entering setupSearchPanel()');
        if (this.userId || !this.getUser().isAdmin()) {
            this.searchPanel = false;

			logger.debug(`setupSearchPanel(): this.searchPanel → ${this.searchPanel}`);
            this.searchManager.reset();

            return;
        }

        super.setupSearchPanel();
		logger.info('<<< Exiting setupSearchPanel()');
    }

    getCreateAttributes() {
		logger.info('>>> Entering getCreateAttributes()');
        const attributes = {};

		logger.debug(`getCreateAttributes(): attributes.assignedUserId → ${attributes.assignedUserId}`);
		logger.debug(`getCreateAttributes(): attributes.assignedUserName → ${attributes.assignedUserName}`);
        if (this.options.params.userId) {
            attributes.assignedUserId = this.options.params.userId;
            attributes.assignedUserName = this.options.params.userName || this.options.params.userId;
        }

		logger.info('<<< Exiting getCreateAttributes()');
        return attributes;
    }
}

export default EmailAccountListView;
