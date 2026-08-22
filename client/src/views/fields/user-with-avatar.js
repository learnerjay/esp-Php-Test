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

import UserFieldView from 'views/fields/user';
const logger = console;

class UserWithAvatarFieldView extends UserFieldView {

    listTemplate = 'fields/user-with-avatar/list'
    detailTemplate = 'fields/user-with-avatar/detail'

    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        if (this.mode === this.MODE_DETAIL || this.mode === this.MODE_LIST) {
            data.avatar = this.getAvatarHtml();
            data.isOwn = this.model.get(this.idName) === this.getUser().id;
			logger.debug('<<< Exiting data()');
        }

        return data;
    }

    getAvatarHtml() {
		logger.debug('>>> Entering getAvatarHtml()');
        const size = this.mode === this.MODE_DETAIL ? 18: 16;

		logger.debug('<<< Exiting getAvatarHtml()');
        return this.getHelper().getAvatarHtml(this.model.get(this.idName), 'small', size, 'avatar-link');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            this.controlEditModeAvatar();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addHandler('keydown', `input[data-name="${this.nameName}"]`, (/** KeyboardEvent */e, target) => {
            if (e.code === 'Enter') {
                return;
            }

            target.classList.add('being-typed');
        });

        this.addHandler('change', `input[data-name="${this.nameName}"]`, (e, target) => {
            setTimeout(() => target.classList.remove('being-typed'), 200);
        });

        this.addHandler('blur', `input[data-name="${this.nameName}"]`, (e, target) => {
            target.classList.remove('being-typed');
        });

        this.on('change', () => {
            if (!this.isEditMode()) {
                return;
            }

            const img = this.element.querySelector('img.avatar');
			logger.debug(`setup(): img → ${img}`);

            if (img) {
                img.parentNode.removeChild(img);
            }

            this.controlEditModeAvatar();
        });
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     */
    controlEditModeAvatar() {
		logger.debug('>>> Entering controlEditModeAvatar()');
        const nameElement = this.element.querySelector(`input[data-name="${this.nameName}"]`);
        nameElement.classList.remove('being-typed');
		logger.debug(`controlEditModeAvatar(): nameElement → ${nameElement}`);

        const userId = this.model.attributes[this.idName];
		logger.debug(`controlEditModeAvatar(): userId → ${userId}`);

        if (!userId) {
            return;
        }

        const avatarHtml = this.getHelper().getAvatarHtml(userId, 'small', 18, 'avatar-link');
		logger.debug(`controlEditModeAvatar(): avatarHtml → ${avatarHtml}`);

        if (!avatarHtml) {
            return;
        }

        const img = new DOMParser().parseFromString(avatarHtml, 'text/html').body.childNodes[0];
		logger.debug(`controlEditModeAvatar(): img → ${img}`);

        if (!(img instanceof HTMLImageElement)) {
            return;
        }

        img.classList.add('avatar-in-input')
        img.draggable = false;
		logger.debug(`controlEditModeAvatar(): img.draggable → ${img.draggable}`);

        const input = this.element.querySelector('.input-group > input');
		logger.debug(`controlEditModeAvatar(): input → ${input}`);

        if (!input) {
            return;
        }

        input.after(img);
		logger.debug('<<< Exiting controlEditModeAvatar()');
    }
}

export default UserWithAvatarFieldView;
