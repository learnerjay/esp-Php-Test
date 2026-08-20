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

import LinkMultipleFieldView from 'views/fields/link-multiple';
const logger = console;

class TeamsFieldView extends LinkMultipleFieldView {

    init() {
		logger.debug('>>> Entering init()');
        this.assignmentPermission = this.getAcl().getPermissionLevel('assignmentPermission');

        super.init();
		logger.debug('<<< Exiting init()');
    }

    getSelectBoolFilterList() {
		logger.debug('>>> Entering getSelectBoolFilterList()');
        if (this.assignmentPermission === 'team' || this.assignmentPermission === 'no') {
			logger.debug('<<< Exiting getSelectBoolFilterList()');
            return ['onlyMy'];
        }
    }

    /** @inheritDoc */
    getOnEmptyAutocomplete() {
		logger.debug('>>> Entering getOnEmptyAutocomplete()');
        if (this.autocompleteOnEmpty) {
            return undefined;
        }

        if (this.assignmentPermission === 'no') {
            return undefined;
        }

        /** @type {Record} */
        const names = this.getUser().get('teamsNames') || {};
		logger.debug(`getOnEmptyAutocomplete(): names → ${names}`);

        const list = this.getUser().getTeamIdList()
            .filter(id => !this.ids.includes(id))
            .map(id => ({
                id: id,
                name: names[id] || id,
            }));

		logger.debug(`getOnEmptyAutocomplete(): list → ${list}`);
		logger.debug('<<< Exiting getOnEmptyAutocomplete()');
        return Promise.resolve(list);
    }
}

export default TeamsFieldView;
