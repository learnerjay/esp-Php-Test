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

class EditDashboardModalView extends ModalView {

    template = 'modals/edit-dashboard'

    className = 'dialog dialog-record'
    cssName = 'edit-dashboard'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            hasLocked: this.hasLocked,
        };
    }

    events = {
        /** @this EditDashboardModalView */
        'click button.add': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            const name = $(e.currentTarget).data('name');

			logger.debug(`function(e=${e}): name → ${name}`);
            this.getParentDashboardView().addDashlet(name);
            this.close();
			logger.debug(`<<< Exiting function(e=${e})`);
        },
    }

    shortcutKeys = {
        'Control+Enter': 'save',
    }

    /**
     * @return {module:views/dashboard}
     */
    getParentDashboardView() {
		logger.debug('>>> Entering getParentDashboardView()');
		logger.debug('<<< Exiting getParentDashboardView()');
        return /** @type module:views/dashboard */this.getParentView();
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [
            {
                name: 'save',
                label: this.options.fromDashboard ? 'Save': 'Apply',
                style: 'primary',
                title: 'Ctrl+Enter',
            },
            {
                name: 'cancel',
                label: 'Cancel',
                title: 'Esc',
            }
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        const dashboardLayout = this.options.dashboardLayout || [];
		logger.debug(`setup(): dashboardLayout → ${dashboardLayout}`);

        const dashboardTabList = [];

        dashboardLayout.forEach(item => {
            if (item.name) {
                dashboardTabList.push(item.name);
            }
        });

        const model = this.model = new Model({}, {entityType: 'Preferences'});
		logger.debug(`setup(): model → ${model}`);

        model.set('dashboardTabList', dashboardTabList);

        this.hasLocked = 'dashboardLocked' in this.options;

        if (this.hasLocked) {
			logger.debug(`setup(): this.hasLocked → ${this.hasLocked}`);
            model.set('dashboardLocked', this.options.dashboardLocked || false);
        }

        this.createView('dashboardTabList', 'views/preferences/fields/dashboard-tab-list', {
            selector: '.field[data-name="dashboardTabList"]',
            defs: {
                name: 'dashboardTabList',
                params: {
                    required: true,
                    noEmptyString: true,
                }
            },
            mode: 'edit',
            model: model,
        });

        if (this.hasLocked) {
            this.createView('dashboardLocked', 'views/fields/bool', {
                selector: '.field[data-name="dashboardLocked"]',
                mode: 'edit',
                model: model,
                defs: {
                    name: 'dashboardLocked',
                },
            })
        }

        this.headerText = this.translate('Edit Dashboard');

        this.dashboardLayout = this.options.dashboardLayout;
		logger.debug(`setup(): this.dashboardLayout → ${this.dashboardLayout}`);
    }

    /**
     * @param {string} field
     * @return {module:views/fields/base}
     */
    getFieldView(field) {
		logger.debug(`>>> Entering getFieldView(field=${field})`);
		logger.debug(`<<< Exiting getFieldView(field=${field})`);
        return this.getView(field);
    }

    actionSave() {
		logger.debug('>>> Entering actionSave()');
        const dashboardTabListView = this.getFieldView('dashboardTabList');

		logger.debug(`actionSave(): dashboardTabListView → ${dashboardTabListView}`);
        dashboardTabListView.fetchToModel();

        if (this.hasLocked) {
            const dashboardLockedView = this.getFieldView('dashboardLocked');
			logger.debug(`actionSave(): dashboardLockedView → ${dashboardLockedView}`);

            dashboardLockedView.fetchToModel();
        }

        if (dashboardTabListView.validate()) {
            return;
        }

        const attributes = {};

        attributes.dashboardTabList = this.model.get('dashboardTabList');

        if (this.hasLocked) {
            attributes.dashboardLocked = this.model.get('dashboardLocked');
        }

        const names = this.model.get('translatedOptions');
		logger.debug(`actionSave(): names → ${names}`);

        const renameMap = {};

        for (const name in names) {
            if (name !== names[name]) {
                renameMap[name] = names[name];
            }
        }

        attributes.renameMap = renameMap;
		logger.debug(`actionSave(): attributes.renameMap → ${attributes.renameMap}`);

        this.trigger('after:save', attributes);

        this.dialog.close();
		logger.debug('<<< Exiting actionSave()');
    }
}

export default EditDashboardModalView;
