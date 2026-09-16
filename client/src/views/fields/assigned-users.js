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

class AssignedUsersFieldView extends LinkMultipleFieldView {

    init() {
		logger.info('>>> Entering init()');
        this.assignmentPermission = this.getAcl().getPermissionLevel('assignmentPermission');

        if (this.assignmentPermission === 'no') {
            this.readOnly = true;
        }

		logger.debug(`init(): this.readOnly → ${this.readOnly}`);
        super.init();
		logger.info('<<< Exiting init()');
    }

    getSelectBoolFilterList() {
		logger.info('>>> Entering getSelectBoolFilterList()');
        if (this.assignmentPermission === 'team') {
			logger.info('<<< Exiting getSelectBoolFilterList()');
            return ['onlyMyTeam'];
        }
    }

    getSelectPrimaryFilterName() {
		logger.info('>>> Entering getSelectPrimaryFilterName()');
		logger.info('<<< Exiting getSelectPrimaryFilterName()');
        return 'active';
    }

    getDetailLinkHtml(id, name) {
		logger.info(`>>> Entering getDetailLinkHtml(id=${id},name=${name})`);
        const html = super.getDetailLinkHtml(id);

		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): html → ${html}`);
        const avatarHtml = this.isDetailMode() || this.isListMode() ?
            this.getHelper().getAvatarHtml(id, 'small', 18, 'avatar-link') : '';
			logger.debug(`getDetailLinkHtml(id=${id},name=${name}): avatarHtml → ${avatarHtml}`);

        if (!avatarHtml) {
            return html;
        }

		logger.info(`<<< Exiting getDetailLinkHtml(id=${id},name=${name})`);
        return avatarHtml + html;
    }

    /** @inheritDoc */
    getOnEmptyAutocomplete() {
		logger.info('>>> Entering getOnEmptyAutocomplete()');
        if (this.params.autocompleteOnEmpty) {
            return undefined;
        }

        if (this.ids && this.ids.includes(this.getUser().id)) {
            return Promise.resolve([]);
        }

		logger.info('<<< Exiting getOnEmptyAutocomplete()');
        return Promise.resolve([
            {
                id: this.getUser().id,
                name: this.getUser().get('name'),
            },
        ]);
    }

    /**
     * @inheritDoc
     */
    prepareEditItemElement(id, name) {
		logger.info(`>>> Entering prepareEditItemElement(id=${id},name=${name})`);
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

		logger.info(`<<< Exiting prepareEditItemElement(id=${id},name=${name})`);
        return itemElement;
    }
}

export default AssignedUsersFieldView;
