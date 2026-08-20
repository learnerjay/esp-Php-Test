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

export default class extends LinkMultipleFieldView {

    init() {
		logger.debug('>>> Entering init()');
        this.messagePermission = this.getAcl().getPermissionLevel('message');
        this.portalPermission = this.getAcl().getPermissionLevel('portal');

        if (this.messagePermission === 'no' && this.portalPermission === 'no') {
            this.readOnly = true;
        }

		logger.debug(`init(): this.readOnly → ${this.readOnly}`);
        super.init();
		logger.debug('<<< Exiting init()');
    }

    getSelectBoolFilterList() {
		logger.debug('>>> Entering getSelectBoolFilterList()');
        if (this.messagePermission === 'team') {
            return ['onlyMyTeam'];
        }

        if (this.portalPermission === 'yes') {
			logger.debug('<<< Exiting getSelectBoolFilterList()');
            return null;
        }
    }

    getSelectPrimaryFilterName() {
		logger.debug('>>> Entering getSelectPrimaryFilterName()');
        if (this.portalPermission === 'yes' && this.messagePermission === 'no') {
		logger.debug('<<< Exiting getSelectPrimaryFilterName()');
            return 'activePortal';
        }

        return 'active';
    }

    getSelectFilterList() {
		logger.debug('>>> Entering getSelectFilterList()');
        if (this.portalPermission === 'yes') {
            if (this.messagePermission === 'no') {
                 return ['activePortal'];
            }

		logger.debug('<<< Exiting getSelectFilterList()');
            return ['active', 'activePortal'];
        }

        return null;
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

            const textElement = itemElement.querySelector('.text');
			logger.debug(`prepareEditItemElement(id=${id},name=${name}): textElement → ${textElement}`);

            textElement?.prepend(img);
        }

		logger.debug(`<<< Exiting prepareEditItemElement(id=${id},name=${name})`);
        return itemElement;
    }
}
