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

import VarcharFieldView from 'views/fields/varchar';
const logger = console;

export default class extends VarcharFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.validations.push(() => this.validateUserName());
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        const userNameRegularExpression = this.getUserNameRegularExpression();
		logger.debug(`afterRender(): userNameRegularExpression → ${userNameRegularExpression}`);

        if (this.isEditMode()) {
            this.$element.on('change', () => {
                let value = this.$element.val();
				logger.debug(`afterRender(): value → ${value}`);
                const re = new RegExp(userNameRegularExpression, 'gi');
				logger.debug(`afterRender(): re → ${re}`);

                value = value
                    .replace(re, '')
                    .replace(/[\s]/g, '_')
                    .toLowerCase();

                this.$element.val(value);
                this.trigger('change');
            });
			logger.debug('<<< Exiting afterRender()');
        }
    }

    getUserNameRegularExpression() {
		logger.debug('>>> Entering getUserNameRegularExpression()');
		logger.debug('<<< Exiting getUserNameRegularExpression()');
        return this.getConfig().get('userNameRegularExpression') || '[^a-z0-9\-@_\.\s]';
    }

    validateUserName() {
		logger.debug('>>> Entering validateUserName()');
        const value = this.model.get(this.name);

		logger.debug(`validateUserName(): value → ${value}`);
        if (!value) {
            return;
        }

        const userNameRegularExpression = this.getUserNameRegularExpression();
		logger.debug(`validateUserName(): userNameRegularExpression → ${userNameRegularExpression}`);

        const re = new RegExp(userNameRegularExpression, 'gi');
		logger.debug(`validateUserName(): re → ${re}`);

        if (!re.test(value)) {
            return;
        }

        const msg = this.translate('fieldInvalid', 'messages').replace('{field}', this.getLabelText());
		logger.debug(`validateUserName(): msg → ${msg}`);

        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateUserName()');
        return true;
    }
}
