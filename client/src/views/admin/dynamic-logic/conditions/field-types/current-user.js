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

import DynamicLogicConditionFieldTypeBaseView from 'views/admin/dynamic-logic/conditions/field-types/base';
import Model from 'model';
const logger = console;

export default class extends DynamicLogicConditionFieldTypeBaseView {

    getValueViewName() {
		logger.debug('>>> Entering getValueViewName()');
		logger.debug('<<< Exiting getValueViewName()');
        return 'views/fields/user';
    }

    getValueFieldName() {
		logger.debug('>>> Entering getValueFieldName()');
		logger.debug('<<< Exiting getValueFieldName()');
        return 'link';
    }

    createModel() {
		logger.debug('>>> Entering createModel()');
        const model = new Model();

        model.setDefs({
            fields: {
                link: {
                    type: 'link',
                    entity: 'User',
                },
            }
        });

		logger.debug(`createModel(): model → ${model}`);
		logger.debug('<<< Exiting createModel()');
        return Promise.resolve(model);
    }

    populateValues() {
		logger.debug('>>> Entering populateValues()');
        if (this.itemData.attribute) {
            this.model.set('linkId', this.itemData.value);
        }

        const name = (this.additionalData.values || {}).name;
		logger.debug(`populateValues(): name → ${name}`);

        this.model.set('linkName', name);
		logger.debug('<<< Exiting populateValues()');
    }

    translateLeftString() {
		logger.debug('>>> Entering translateLeftString()');
		logger.debug('<<< Exiting translateLeftString()');
        return '$' + this.translate('User', 'scopeNames');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        /** @type {import('views/fields/base').default} */
        const valueView = this.getView('value');
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug(`fetch(): valueView → ${valueView}`);

        valueView.fetchToModel();

		logger.debug('<<< Exiting fetch()');
        return {
            type: this.type,
            attribute: '$user.id',
            data: {
                values: {
                    name: this.model.get('linkName'),
                },
            },
            value: this.model.get('linkId'),
        };
    }
}
