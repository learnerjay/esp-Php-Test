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
const logger = console;

class LabelManagerEditView extends View {

    template = 'admin/label-manager/edit'

    /**
     * @type {Object.<string, Object.<string, string>>}
     */
    scopeData

    events = {
        /** @this LabelManagerEditView */
        'click [data-action="toggleCategory"]': function (e) {
            const name = $(e.currentTarget).data('name');

            this.toggleCategory(name);
        },
        /** @this LabelManagerEditView */
        'keyup input[data-name="quick-search"]': function (e) {
            this.processQuickSearch(e.currentTarget.value);
        },
        /** @this LabelManagerEditView */
        'click [data-action="showCategory"]': function (e) {
            const name = $(e.currentTarget).data('name');

            this.showCategory(name);
        },
        /** @this LabelManagerEditView */
        'click [data-action="hideCategory"]': function (e) {
            const name = $(e.currentTarget).data('name');

            this.hideCategory(name);
        },
        /** @this LabelManagerEditView */
        'click [data-action="cancel"]': function () {
            this.actionCancel();
        },
        /** @this LabelManagerEditView */
        'click [data-action="save"]': function () {
            this.actionSave();
        },
        /** @this LabelManagerEditView */
        'change input.label-value': function (e) {
            const name = $(e.currentTarget).data('name');
            const value = $(e.currentTarget).val();

            this.setLabelValue(name, value);
        },
    }

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            categoryList: this.getCategoryList(),
            scope: this.scope,
        };
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.scope = this.options.scope;
        this.language = this.options.language;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.categoryShownMap = {};
        this.dirtyLabelList = [];

        this.wait(
            Espo.Ajax.postRequest('LabelManager/action/getScopeData', {
                scope: this.scope,
                language: this.language,
            }).then(data => {
                this.scopeData = data;
				logger.debug(`setup(): this.language → ${this.language}`);
				logger.debug(`setup(): this.categoryShownMap → ${this.categoryShownMap}`);
				logger.debug(`setup(): this.dirtyLabelList → ${this.dirtyLabelList}`);
				logger.debug(`setup(): this.scopeData → ${this.scopeData}`);

                this.scopeDataInitial = Espo.Utils.cloneDeep(this.scopeData);

                Object.keys(this.scopeData).forEach(category => {
					logger.info('<<< Exiting setup()');
                    this.createView(category, 'views/admin/label-manager/category', {
                        selector: `.panel-body[data-name="${category}"]`,
                        categoryData: this.getCategoryData(category),
                        scope: this.scope,
                        language: this.language,
                    });
                });
            })
        );
    }

    getCategoryList() {
		logger.info('>>> Entering getCategoryList()');
		logger.info('<<< Exiting getCategoryList()');
        return Object.keys(this.scopeData).sort((v1, v2) => {
            return v1.localeCompare(v2);
        });
    }

    setLabelValue(name, value) {
		logger.info(`>>> Entering setLabelValue(name=${name},value=${value})`);
        const category = name.split('[.]')[0];

		logger.debug(`setLabelValue(name=${name},value=${value}): category → ${category}`);
        value = value.replace(/\\\\n/i, '\n');
        value = value.trim();

		logger.debug(`setLabelValue(name=${name},value=${value}): value → ${value}`);
        this.scopeData[category][name] = value;

        this.dirtyLabelList.push(name);
        this.setConfirmLeaveOut(true);

        if (!this.getCategoryView(category)) {
            return;
        }

        this.getCategoryView(category).categoryData[name] = value;
		logger.info(`<<< Exiting setLabelValue(name=${name},value=${value})`);
    }

    /**
     * @param {string} category
     * @return {import('./category').default}
     */
    getCategoryView(category) {
		logger.info(`>>> Entering getCategoryView(category=${category})`);
		logger.info(`<<< Exiting getCategoryView(category=${category})`);
        return this.getView(category);
    }

    setConfirmLeaveOut(value) {
		logger.info(`>>> Entering setConfirmLeaveOut(value=${value})`);
        this.getRouter().confirmLeaveOut = value;
		logger.info(`<<< Exiting setConfirmLeaveOut(value=${value})`);
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        this.$save = this.$el.find('button[data-action="save"]');
        this.$cancel = this.$el.find('button[data-action="cancel"]');

        this.$panels = this.$el.find('.category-panel');
        this.$noData = this.$el.find('.no-data');
		logger.info('<<< Exiting afterRender()');
    }

    actionSave() {
		logger.info('>>> Entering actionSave()');
        this.$save.addClass('disabled').attr('disabled');
        this.$cancel.addClass('disabled').attr('disabled');

        const data = {};

        this.dirtyLabelList.forEach(name => {
            const category = name.split('[.]')[0];
			logger.debug(`actionSave(): category → ${category}`);

            data[name] = this.scopeData[category][name];
        });

        Espo.Ui.notify(this.translate('saving', 'messages'));

        Espo.Ajax.postRequest('LabelManager/action/saveLabels', {
            scope: this.scope,
            language: this.language,
            labels: data,
        })
        .then(/** Record.<string, Record<string, string>>*/returnData => {
            this.scopeData = returnData;
            this.scopeDataInitial = Espo.Utils.cloneDeep(this.scopeData);
			logger.debug(`actionSave(): this.scopeData → ${this.scopeData}`);
            this.dirtyLabelList = [];
            this.setConfirmLeaveOut(false);

			logger.debug(`actionSave(): this.dirtyLabelList → ${this.dirtyLabelList}`);
            this.$save.removeClass('disabled').removeAttr('disabled');
            this.$cancel.removeClass('disabled').removeAttr('disabled');

            for (const key in returnData) {
                const items = returnData[key];

                for (const [path, value] of Object.entries(items)) {
                    const input = this.element.querySelector(`input.label-value[data-name="${path}"]`);
					logger.debug(`actionSave(): input → ${input}`);
					logger.debug(`actionSave(): input.value → ${input.value}`);

                    if (!(input instanceof HTMLInputElement)) {
                        continue;
                    }

                    input.value = value;
                }
            }

            Espo.Ui.success(this.translate('Saved'));

            this.getHelper().broadcastChannel.postMessage('update:language');
            this.getLanguage().loadSkipCache();
        })
        .catch(() => {
            this.$save.removeClass('disabled').removeAttr('disabled');
			logger.error('Exception in actionSave()');
            this.$cancel.removeClass('disabled').removeAttr('disabled');
        });
		logger.info('<<< Exiting actionSave()');
    }

    actionCancel() {
		logger.info('>>> Entering actionCancel()');
        this.scopeData = Espo.Utils.cloneDeep(this.scopeDataInitial);
        this.dirtyLabelList = [];

        this.setConfirmLeaveOut(false);
		logger.debug(`actionCancel(): this.dirtyLabelList → ${this.dirtyLabelList}`);

        this.getCategoryList().forEach(category => {
            if (!this.getCategoryView(category)) {
                return;
            }

            this.getCategoryView(category).categoryData = this.scopeData[category];
            this.getCategoryView(category).reRender();
        });
		logger.info('<<< Exiting actionCancel()');
    }

    toggleCategory(category) {
	logger.info(`>>> Entering toggleCategory(category=${category})`);

        !this.categoryShownMap[category] ?
            this.showCategory(category) :
            this.hideCategory(category);
			logger.info(`<<< Exiting toggleCategory(category=${category})`);
    }

    showCategory(category) {
		logger.info(`>>> Entering showCategory(category=${category})`);
        this.$el.find(`a[data-action="showCategory"][data-name="${category}"]`).addClass('hidden');

        this.$el.find(`a[data-action="hideCategory"][data-name="${category}"]`).removeClass('hidden');
        this.$el.find(`.panel-body[data-name="${category}"]`).removeClass('hidden');

        this.categoryShownMap[category] = true;
		logger.info(`<<< Exiting showCategory(category=${category})`);
    }

    hideCategory(category) {
		logger.info(`>>> Entering hideCategory(category=${category})`);
        this.$el.find(`.panel-body[data-name="${category}"]`).addClass('hidden');
        this.$el.find(`a[data-action="showCategory"][data-name="${category}"]`).removeClass('hidden');
        this.$el.find(`a[data-action="hideCategory"][data-name="${category}"]`).addClass('hidden');

        this.categoryShownMap[category] = false;
		logger.info(`<<< Exiting hideCategory(category=${category})`);
    }

    getCategoryData(category) {
		logger.info(`>>> Entering getCategoryData(category=${category})`);
		logger.info(`<<< Exiting getCategoryData(category=${category})`);
        return this.scopeData[category] || {};
    }

    processQuickSearch(text) {
		logger.info(`>>> Entering processQuickSearch(text=${text})`);
        text = text.trim();

		logger.debug(`processQuickSearch(text=${text}): text → ${text}`);
        if (!text) {
            this.$panels.removeClass('hidden');
            this.$panels.find('.row').removeClass('hidden');
            this.$noData.addClass('hidden');

            return;
        }

        const matchedCategoryList = [];
        /** @type {Object.<string, string[]>} */
        const matchedMapList = {};

        const lowerCaseText = text.toLowerCase();
		logger.debug(`processQuickSearch(text=${text}): lowerCaseText → ${lowerCaseText}`);

        let anyMatched = false;

        Object.keys(this.scopeData).forEach(/** string */category => {
            matchedMapList[category] = []

            Object.keys(this.scopeData[category]).forEach(/** string */item => {
                let matched = false;

                const value = /** @type {string} */this.scopeData[category][item];

                if (
                    value.toLowerCase().indexOf(lowerCaseText) === 0 ||
                    item.toLowerCase().indexOf(lowerCaseText) === 0
                ) {
                    matched = true;
                }

                if (!matched) {
                    const wordList = value.split(' ').concat(value.split(' '));

                    for (const word of wordList) {
                        if (word.toLowerCase().indexOf(lowerCaseText) === 0) {
                            matched = true;

                            break;
                        }
                    }
                }

                if (!matched) {
                    return;
                }

                anyMatched = true;

                matchedMapList[category].push(item);

                if (!matchedCategoryList.includes(category)) {
                    matchedCategoryList.push(category);
                }
            });
        });

        if (!anyMatched) {
            this.$panels.addClass('hidden');
            this.$panels.find('.row').addClass('hidden');
            this.$noData.removeClass('hidden');

            return;
        }

        this.$noData.addClass('hidden');

        Object.keys(this.scopeData).forEach(/** string */category => {
            const $categoryPanel = this.$panels.filter(`[data-name="${category}"]`);

            Object.keys(this.scopeData[category]).forEach(/** string */item => {
                const $row = $categoryPanel.find(`.row[data-name="${item}"]`);

                matchedMapList[category].includes(item) ?
                    $row.removeClass('hidden') :
                    $row.addClass('hidden');
            });

            matchedCategoryList.includes(category) ?
                $categoryPanel.removeClass('hidden') :
                $categoryPanel.addClass('hidden');
        });
		logger.info(`<<< Exiting processQuickSearch(text=${text})`);
    }
}

export default LabelManagerEditView;
