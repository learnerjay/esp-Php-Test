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

import TextFieldView from 'views/fields/text';
const logger = console;

export default class extends TextFieldView {

    detailTemplateContent = `**********`

    validations = ['required']

    changingMode = false

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            isNew: this.model.isNew(),
            ...super.data(),
        };
    }

    afterRenderEdit() {
		logger.debug('>>> Entering afterRenderEdit()');
        super.afterRenderEdit();

        if (!this.model.isNew() && !this.changingMode) {
            this.element.innerHTML = '';

            const a = document.createElement('a');
			logger.debug(`afterRenderEdit(): a → ${a}`);
            a.role = 'button';
            a.onclick = () => this.changePassword();
			logger.debug(`afterRenderEdit(): a.role → ${a.role}`);
            a.textContent = this.translate('change');

            this.element.appendChild(a);
			logger.debug('<<< Exiting afterRenderEdit()');
        }
    }

    onDetailModeSet() {
		logger.debug('>>> Entering onDetailModeSet()');
        this.changingMode = false;

		logger.debug(`onDetailModeSet(): this.changingMode → ${this.changingMode}`);
        return super.onDetailModeSet();
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        if (!this.model.isNew() && !this.changingMode) {
			const _start_fetch = Date.now();
            return {};
        }

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug('<<< Exiting fetch()');
        return super.fetch();
    }

    async changePassword() {
		logger.debug('>>> Entering changePassword()');
        this.changingMode = true;

        await this.reRender();
		logger.debug('<<< Exiting changePassword()');
    }
}
