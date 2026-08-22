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

import ModalView from 'views/modal';
import Model from 'model';
const logger = console;

export default class LayoutEditAttributesView extends ModalView {

    templateContent = `
        <div class="panel panel-default no-side-margin">
            <div class="panel-body">
                <div class="edit-container">{{{edit}}}</div>
            </div>
        </div>
    `

    className = 'dialog dialog-record'

    shortcutKeys = {
        /** @this LayoutEditAttributesView */
        'Control+Enter': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            this.actionSave();

            e.preventDefault();
            e.stopPropagation();
			logger.debug(`<<< Exiting function(e=${e})`);
        },
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [
            {
                name: 'save',
                text: this.translate('Apply'),
                style: 'primary',
            },
            {
                name: 'cancel',
                text: this.translate('Cancel'),
            },
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        const model = new Model();
		logger.debug(`setup(): model → ${model}`);

        model.name = 'LayoutManager';
		logger.debug(`setup(): model.name → ${model.name}`);

        model.set(this.options.attributes || {});

        this.headerText = undefined;

		logger.debug(`setup(): this.headerText → ${this.headerText}`);
        if (this.options.languageCategory) {
            this.headerText = this.translate(
                this.options.name,
                this.options.languageCategory,
                this.options.scope
            );
        }

        let attributeList = Espo.Utils.clone(this.options.attributeList || []);

        const filteredAttributeList = [];

        attributeList.forEach(item => {
            const defs = this.options.attributeDefs[item] || {};

            if (defs.readOnly || defs.hidden) {
                return;
            }

            filteredAttributeList.push(item);
        });

		logger.debug('<<< Exiting setup()');
        attributeList = filteredAttributeList;

        this.createView('edit', 'views/admin/layouts/record/edit-attributes', {
            selector: '.edit-container',
            attributeList: attributeList,
            attributeDefs: this.options.attributeDefs,
            dynamicLogicDefs: this.options.dynamicLogicDefs,
            model: model,
        });
    }

    actionSave() {
		logger.debug('>>> Entering actionSave()');
        const editView = /** @type {import('views/record/edit').default} */this.getView('edit');

		const _start_actionSave = Date.now();
		logger.debug(`actionSave(): editView → ${editView}`);
        const attrs = editView.fetch();

		logger.debug(`actionSave(): attrs → ${attrs}`);
        editView.model.set(attrs, {silent: true});

        if (editView.validate()) {
            return;
        }

        const attributes = editView.model.attributes;

        this.trigger('after:save', attributes);

		logger.info(`actionSave(): API call took ${Date.now() - _start_actionSave} ms`);
		logger.debug('<<< Exiting actionSave()');
        return true;
    }
}
