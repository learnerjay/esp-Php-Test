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

import AttendeesFieldView from 'modules/crm/views/meeting/fields/attendees';
const logger = console;

export default class extends AttendeesFieldView {

    selectPrimaryFilterName = 'active'

    init() {
		logger.debug('>>> Entering init()');
        this.assignmentPermission = this.getAcl().getPermissionLevel('assignmentPermission');

        if (this.assignmentPermission === 'no') {
            this.readOnly = true;
        }

		logger.debug(`init(): this.readOnly → ${this.readOnly}`);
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

    /**
     * @private
     * @param {string} id
     * @return {string}
     */
    getIconHtml(id) {
		logger.debug(`>>> Entering getIconHtml(id=${id})`);
		logger.debug(`<<< Exiting getIconHtml(id=${id})`);
        return this.getHelper().getAvatarHtml(id, 'small', 18, 'avatar-link');
    }

    /**
     * @inheritDoc
     */
    prepareEditItemElement(id, name) {
		logger.debug(`>>> Entering prepareEditItemElement(id=${id},name=${name})`);
        const itemElement = super.prepareEditItemElement(id, name);

		logger.debug(`prepareEditItemElement(id=${id},name=${name}): itemElement → ${itemElement}`);
        const avatarHtml = this.getHelper().getAvatarHtml(id, 'small', 18, 'avatar-link');
		logger.debug(`prepareEditItemElement(id=${id},name=${name}): avatarHtml → ${avatarHtml}`);

        if (avatarHtml) {
            const img = new DOMParser().parseFromString(avatarHtml, 'text/html').body.childNodes[0];
			logger.debug(`prepareEditItemElement(id=${id},name=${name}): img → ${img}`);

            const nameElement = itemElement.children[0].querySelector('.link-item-name');
			logger.debug(`prepareEditItemElement(id=${id},name=${name}): nameElement → ${nameElement}`);

            if (nameElement) {
                nameElement.prepend(img);
            }
        }

		logger.debug(`<<< Exiting prepareEditItemElement(id=${id},name=${name})`);
        return itemElement;
    }
}
