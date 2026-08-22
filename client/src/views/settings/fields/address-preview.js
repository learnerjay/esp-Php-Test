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

import AddressFieldView from 'views/fields/address';
const logger = console;

export default class extends AddressFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        const mainModel = this.model;
        const model = mainModel.clone();
		logger.debug(`setup(): model → ${model}`);

        model.entityType = mainModel.entityType;
		logger.debug(`setup(): model.entityType → ${model.entityType}`);
        model.name = mainModel.name;

        model.set({
            addressPreviewStreet: 'Street',
            addressPreviewPostalCode: 'PostalCode',
            addressPreviewCity: 'City',
            addressPreviewState: 'State',
            addressPreviewCountry: 'Country',
        });

		logger.debug(`setup(): model.name → ${model.name}`);
        this.listenTo(mainModel, 'change:addressFormat', () => {
            model.set('addressFormat', mainModel.get('addressFormat'));

            this.reRender();
        });

        this.model = model;
		logger.debug(`setup(): this.model → ${this.model}`);
    }

    getAddressFormat() {
		logger.debug('>>> Entering getAddressFormat()');
		logger.debug('<<< Exiting getAddressFormat()');
        return this.model.get('addressFormat') || 1;
    }
}
