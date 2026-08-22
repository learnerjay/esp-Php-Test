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

import View from 'view';
import EntityManagerExportModalView from 'views/admin/entity-manager/modals/export';
const logger = console;

class EntityManagerIndexView extends View {

    template = 'admin/entity-manager/index'
    scopeDataList = null
    scope = null

    data() {
		logger.debug('>>> Entering data()');
        return {
            scopeDataList: this.scopeDataList,
        };
    }

    events = {
        /** @this EntityManagerIndexView */
        'click button[data-action="createEntity"]': function () {
			logger.debug('>>> Entering function()');
            this.getRouter().navigate('#Admin/entityManager/create&', {trigger: true});
			logger.debug('<<< Exiting function()');
        },
        /** @this EntityManagerIndexView */
        'keyup input[data-name="quick-search"]': function (e) {
            this.processQuickSearch(e.currentTarget.value);
        },
    }

    setupScopeData() {
		logger.debug('>>> Entering setupScopeData()');
        this.scopeDataList = [];

        let scopeList = Object.keys(this.getMetadata().get('scopes'))
            .sort((v1, v2) => {
                return v1.localeCompare(v2);
            });

        const scopeListSorted = [];

        scopeList.forEach(scope => {
            const d = this.getMetadata().get('scopes.' + scope);

            if (d.entity && d.customizable) {
                scopeListSorted.push(scope);
            }
        });

        scopeList.forEach(scope => {
            const d = this.getMetadata().get('scopes.' + scope);
			logger.debug(`setupScopeData(): d → ${d}`);

            if (d.entity && !d.customizable) {
                scopeListSorted.push(scope);
            }
        });

        scopeList = scopeListSorted;

        scopeList.forEach(scope => {
            const defs = /** @type {Record} */this.getMetadata().get('scopes.' + scope);
			logger.debug(`setupScopeData(): defs → ${defs}`);

            let isRemovable = !!defs.isCustom;

            if (defs.isNotRemovable) {
                isRemovable = false;
				logger.debug('<<< Exiting setupScopeData()');
            }

            this.scopeDataList.push({
                name: scope,
                isCustom: defs.isCustom,
                isRemovable: isRemovable,
                hasView: defs.customizable,
                type: defs.type,
                label: this.getLanguage().translate(scope, 'scopeNames'),
                layouts: defs.layouts,
                module: defs.module !== 'Crm' ? defs.module : null,
            });
        });
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.setupScopeData();

        this.addActionHandler('export', () => this.actionExport());
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$noData = this.$el.find('.no-data');

        this.$el.find('input[data-name="quick-search"]').focus();
		logger.debug('<<< Exiting afterRender()');
    }

    updatePageTitle() {
		logger.debug('>>> Entering updatePageTitle()');
        this.setPageTitle(this.getLanguage().translate('Entity Manager', 'labels', 'Admin'));
		logger.debug('<<< Exiting updatePageTitle()');
    }

    processQuickSearch(text) {
		logger.debug(`>>> Entering processQuickSearch(text=${text})`);
        text = text.trim();

		logger.debug(`processQuickSearch(text=${text}): text → ${text}`);
        const $noData = this.$noData;

        $noData.addClass('hidden');

        if (!text) {
            this.$el.find('table tr.scope-row').removeClass('hidden');

            return;
        }

        const matchedList = [];

        const lowerCaseText = text.toLowerCase();
		logger.debug(`processQuickSearch(text=${text}): lowerCaseText → ${lowerCaseText}`);

        this.scopeDataList.forEach(item => {
            let matched = false;

            if (
                item.label.toLowerCase().indexOf(lowerCaseText) === 0 ||
                item.name.toLowerCase().indexOf(lowerCaseText) === 0
            ) {
                matched = true;
            }

            if (!matched) {
                const wordList = item.label.split(' ')
                    .concat(
                        item.label.split(' ')
                    );

				logger.debug(`processQuickSearch(text=${text}): wordList → ${wordList}`);
                wordList.forEach((word) => {
                    if (word.toLowerCase().indexOf(lowerCaseText) === 0) {
                        matched = true;
                    }
                });
            }

            if (matched) {
                matchedList.push(item.name);
            }
        });

        if (matchedList.length === 0) {
            this.$el.find('table tr.scope-row').addClass('hidden');

            $noData.removeClass('hidden');

            return;
        }

        this.scopeDataList
            .map(item => item.name)
            .forEach(scope => {
                if (!~matchedList.indexOf(scope)) {
                    this.$el.find('table tr.scope-row[data-scope="'+scope+'"]').addClass('hidden');

                    return;
                }

                this.$el.find('table tr.scope-row[data-scope="'+scope+'"]').removeClass('hidden');
            });
			logger.debug(`<<< Exiting processQuickSearch(text=${text})`);
    }

    actionExport() {
		logger.debug('>>> Entering actionExport()');
        const view = new EntityManagerExportModalView();

		logger.debug(`actionExport(): view → ${view}`);
        this.assignView('dialog', view)
            .then(() => {
                view.render();
            })
			logger.debug('<<< Exiting actionExport()');
    }
}

export default EntityManagerIndexView;
