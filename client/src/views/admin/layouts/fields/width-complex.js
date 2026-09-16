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
import EnumFieldView from 'views/fields/enum';
import Model from 'model';
import FloatFieldView from 'views/fields/float';
const logger = console;

class LayoutWidthComplexFieldView extends BaseFieldView {

    editTemplateContent = `
        <div class="row">
            <div data-name="value" class="col-sm-6">{{{value}}}</div>
            <div data-name="unit" class="col-sm-6">{{{unit}}}</div>
        </div>

    `
    getAttributeList() {
		logger.info('>>> Entering getAttributeList()');
		logger.info('<<< Exiting getAttributeList()');
        return ['width', 'widthPx'];
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.auxModel =
            /**
             * @type {
             *     Model<{
             *         width: number|null,
             *         unit: string|null,
             *         value: number|null,
             *     }>
             * }
             */
            new Model();

        this.syncAuxModel();

        this.listenTo(this.model, 'change', (m, /** Record */o) => {
            if (o.ui) {
                return;
            }

            this.syncAuxModel();
        });

        const unitView = new EnumFieldView({
            name: 'unit',
            mode: 'edit',
            model: this.auxModel,
            params: {
                options: [
                    '%',
                    'px',
                ],
            },
        });

        const valueView = this.valueView = new FloatFieldView({
            name: 'value',
            mode: 'edit',
            model: this.auxModel,
            params: {
                min: this.getMinValue(),
                max: this.getMaxValue(),
            },
            labelText: this.translate('Value'),
        });

		logger.debug(`setup(): unitView → ${unitView}`);
        this.assignView('unit', unitView, '[data-name="unit"]');
        this.assignView('value', valueView, '[data-name="value"]');
		logger.debug(`setup(): valueView → ${valueView}`);

        this.listenTo(this.auxModel, 'change', (m, o) => {
            if (!o.ui) {
                return;
            }

            this.valueView.params.max = this.getMaxValue();
            this.valueView.params.min = this.getMinValue();

            this.model.set(this.fetch(), {ui: true});
        });
		const _start_setup_47 = Date.now();
    }

    getMinValue() {
		logger.info('>>> Entering getMinValue()');
		logger.info('<<< Exiting getMinValue()');
        return this.auxModel.attributes.unit === 'px' ? 30 : 5;
    }

    getMaxValue() {
		logger.info('>>> Entering getMaxValue()');
		logger.info('<<< Exiting getMaxValue()');
        return this.auxModel.attributes.unit === 'px' ? 768 : 95;
    }

    validate() {
        return this.valueView.validate();
    }

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_120 = Date.now();
        if (this.auxModel.attributes.unit === 'px') {
            return {
                width: null,
                widthPx: this.auxModel.attributes.value,
            };
        }

		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_120} ms`);
        return {
            width: this.auxModel.attributes.value,
            widthPx: null,
        };
    }

    syncAuxModel() {
		logger.info('>>> Entering syncAuxModel()');
        const width = this.model.attributes.width;
        const widthPx = this.model.attributes.widthPx;

		logger.info('<<< Exiting syncAuxModel()');
        const unit = width || !widthPx ? '%' : 'px';

        this.auxModel.setMultiple({
            unit: unit,
            value: unit === 'px' ? widthPx : width,
        });
    }
}

// noinspection JSUnusedGlobalSymbols
export default LayoutWidthComplexFieldView;
