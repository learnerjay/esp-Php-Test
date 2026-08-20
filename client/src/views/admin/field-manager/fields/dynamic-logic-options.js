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
import Model from 'model';
const logger = console;

export default class extends BaseFieldView {

    editTemplate = 'admin/field-manager/fields/dynamic-logic-options/edit'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            itemDataList: this.itemDataList,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('editConditions', (e, target) => this.edit(parseInt(target.dataset.index)));
        this.addActionHandler('removeOptionList', (e, target) => this.removeItem(parseInt(target.dataset.index)));
        this.addActionHandler('addOptionList', () => this.addOptionList());

        this.optionsDefsList = Espo.Utils.cloneDeep(this.model.get(this.name)) || []
        this.scope = this.options.scope;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.setupItems();
        this.setupItemViews();
		logger.debug('<<< Exiting setup()');
    }

    setupItems() {
		logger.debug('>>> Entering setupItems()');
        this.itemDataList = [];

		logger.debug(`setupItems(): this.itemDataList → ${this.itemDataList}`);
        this.optionsDefsList.forEach((item, i) => {
			logger.debug('<<< Exiting setupItems()');
            this.itemDataList.push({
                conditionGroupViewKey: `conditionGroup${i.toString()}`,
                optionsViewKey: 'options' + i.toString(),
                index: i,
            });
        });
    }

    setupItemViews() {
		logger.debug('>>> Entering setupItemViews()');
        this.optionsDefsList.forEach((item, i) => {
            this.createStringView(i);

            this.createOptionsView(i);
        });
		logger.debug('<<< Exiting setupItemViews()');
    }

    createOptionsView(num) {
		logger.debug(`>>> Entering createOptionsView(num=${num})`);
        const key = `options${num.toString()}`;

		logger.warn(`createOptionsView(num=${num}): key → ${key}`);
        if (!this.optionsDefsList[num]) {
            return;
        }

        const model = new Model();
		logger.debug(`createOptionsView(num=${num}): model → ${model}`);

        model.set('options', this.optionsDefsList[num].optionList || []);

        this.createView(key, 'views/fields/multi-enum', {
            selector: `.options-container[data-key="${key}"]`,
            model: model,
            name: 'options',
            mode: 'edit',
            params: {
                options: this.model.get('options'),
                translatedOptions: this.model.get('translatedOptions')
            }
        }, view => {
            if (this.isRendered()) {
                view.render();
            }

            this.listenTo(this.model, 'change:options', () => {
                view.setTranslatedOptions(this.getTranslatedOptions());

                view.setOptionList(this.model.get('options'));
            });

            this.listenTo(model, 'change', () => {
                this.optionsDefsList[num].optionList = model.get('options') || [];
            });
        });
		logger.debug(`<<< Exiting createOptionsView(num=${num})`);
    }

    getTranslatedOptions() {
		logger.debug('>>> Entering getTranslatedOptions()');
        if (this.model.get('translatedOptions')) {
            return this.model.get('translatedOptions');
        }

        const translatedOptions = {};

        const list = this.model.get('options') || [];
		logger.debug(`getTranslatedOptions(): list → ${list}`);

        list.forEach((value) => {
            translatedOptions[value] = this.getLanguage()
                .translateOption(value, this.options.field, this.options.scope);
        });

		logger.debug('<<< Exiting getTranslatedOptions()');
        return translatedOptions;
    }

    createStringView(num) {
		logger.debug(`>>> Entering createStringView(num=${num})`);
        const key = 'conditionGroup' + num.toString();

		logger.warn(`createStringView(num=${num}): key → ${key}`);
        if (!this.optionsDefsList[num]) {
            return;
        }

        this.createView(key, 'views/admin/dynamic-logic/conditions-string/group-base', {
            selector: `.string-container[data-key="${key}"]`,
            itemData: {
                value: this.optionsDefsList[num].conditionGroup
            },
            operator: 'and',
            scope: this.scope,
        }, view => {
            if (this.isRendered()) {
                view.render();
            }
        });
		logger.debug(`<<< Exiting createStringView(num=${num})`);
    }

    edit(num) {
		logger.debug(`>>> Entering edit(num=${num})`);
        this.createView('modal', 'views/admin/dynamic-logic/modals/edit', {
            conditionGroup: this.optionsDefsList[num].conditionGroup,
            scope: this.options.scope,
        }, (view) => {
            view.render();

            this.listenTo(view, 'apply', (conditionGroup) => {
                this.optionsDefsList[num].conditionGroup = conditionGroup;

                this.trigger('change');

                this.createStringView(num);
            });
        });
		logger.debug(`<<< Exiting edit(num=${num})`);
    }

    addOptionList() {
		logger.debug('>>> Entering addOptionList()');
        this.optionsDefsList.push({
            optionList: this.model.get('options') || [],
            conditionGroup: null,
        });

        this.setupItems();
        this.reRender();
        this.setupItemViews();

        this.trigger('change');
		logger.debug('<<< Exiting addOptionList()');
    }

    removeItem(num) {
		logger.debug(`>>> Entering removeItem(num=${num})`);
        this.optionsDefsList.splice(num, 1);

        this.setupItems();
        this.reRender();
        this.setupItemViews();

        this.trigger('change');
		logger.debug(`<<< Exiting removeItem(num=${num})`);
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = {};

		logger.info(`fetch(): API call took ${Date.now() - _start} ms`);
        data[this.name] = this.optionsDefsList;

        if (!this.optionsDefsList.length) {
            data[this.name] = null;
        }

		logger.debug('<<< Exiting fetch()');
        return data;
    }
}
