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

import BaseFieldView from 'views/fields/base';
const logger = console;

class PasswordFieldView extends BaseFieldView {

    type = 'password'

    detailTemplate = 'fields/password/detail'
    editTemplate = 'fields/password/edit'

    validations = ['required', 'confirm']

    changePassword() {
		logger.debug('>>> Entering changePassword()');
        this.$el.find('[data-action="change"]').addClass('hidden');
        this.$element.removeClass('hidden');

        this.changing = true;
		logger.debug(`changePassword(): this.changing → ${this.changing}`);
		logger.debug('<<< Exiting changePassword()');
    }

    data() {
		logger.debug('>>> Entering data()');
        return {
            isNew: this.model.isNew(),
            ...super.data(),
        }
		logger.debug('<<< Exiting data()');
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addActionHandler('change', () => this.changePassword());
		logger.debug('<<< Exiting setup()');
    }

    // noinspection JSUnusedGlobalSymbols
    validateConfirm() {
		logger.debug('>>> Entering validateConfirm()');
        if (!this.model.has(this.name + 'Confirm')) {
            return;
        }

        if (this.model.get(this.name) !== this.model.get(this.name + 'Confirm')) {
            const msg = this.translate('fieldBadPasswordConfirm', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateConfirm(): msg → ${msg}`);
            this.showValidationMessage(msg);

			logger.debug('<<< Exiting validateConfirm()');
            return true;
        }
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        this.changing = false;

		logger.debug(`afterRender(): this.changing → ${this.changing}`);
        if (this.params.readyToChange) {
            this.changePassword();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    fetch() {
		logger.debug('>>> Entering fetch()'); const _start = Date.now();
        if (!this.model.isNew() && !this.changing) {
            return {};
        }

		logger.info(`fetch(): API call took ${Date.now() - _start} ms`);
		logger.debug('<<< Exiting fetch()');
        return super.fetch();
    }
}

export default PasswordFieldView;
