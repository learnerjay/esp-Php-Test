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

import UserWithAvatarFieldView from 'views/fields/user-with-avatar';
const logger = console;

class AssignedUserFieldView extends UserWithAvatarFieldView {

    init() {
		logger.debug('>>> Entering init()');
        this.assignmentPermission = this.getAcl().getPermissionLevel('assignmentPermission');

        if (this.assignmentPermission === 'no') {
            this.setReadOnly(true);
        }

        super.init();
		logger.debug('<<< Exiting init()');
    }

    getSelectBoolFilterList() {
		logger.debug('>>> Entering getSelectBoolFilterList()');
        if (this.assignmentPermission === 'team') {
			logger.debug('<<< Exiting getSelectBoolFilterList()');
            return ['onlyMyTeam'];
        }
    }

    getSelectPrimaryFilterName() {
		logger.debug('>>> Entering getSelectPrimaryFilterName()');
		logger.debug('<<< Exiting getSelectPrimaryFilterName()');
        return 'active';
    }

    /** @inheritDoc */
    getOnEmptyAutocomplete() {
		logger.debug('>>> Entering getOnEmptyAutocomplete()');
        if (this.params.autocompleteOnEmpty) {
		logger.debug('<<< Exiting getOnEmptyAutocomplete()');
            return undefined;
        }

        return Promise.resolve([
            {
                id: this.getUser().id,
                name: this.getUser().get('name'),
            },
        ]);
    }
}

export default AssignedUserFieldView;
