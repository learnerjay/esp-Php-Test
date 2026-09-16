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

import EnumFieldView from 'views/fields/enum';
const logger = console;

export default class extends EnumFieldView {

    getAttributeList() {
		logger.info('>>> Entering getAttributeList()');
		logger.info('<<< Exiting getAttributeList()');
        return [
            ...super.getAttributeList(),
            'entityType',
        ];
    }

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.model.onChange({
            owner: this,
            attributes: ['entityType'],
            callback: () => this.setupTranslation(),
        });
		logger.info('<<< Exiting setup()');
    }

    setupTranslation() {
		logger.info('>>> Entering setupTranslation()');
        const entityType = this.model.attributes.entityType;

        if (!entityType) {
            this.setTranslatedOptions({});

            return;
        }

        const field = this.getMetadata().get(`scopes.${entityType}.statusField`);
		logger.debug(`setupTranslation(): field → ${field}`);

        if (!field) {
            this.setTranslatedOptions({});

            return;
        }

        this.setTranslatedOptions({
            [field]: this.translate(field, 'fields', entityType),
        });
		logger.info('<<< Exiting setupTranslation()');
    }
}
