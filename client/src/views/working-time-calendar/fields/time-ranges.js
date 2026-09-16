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
const logger = console;

export default class extends BaseFieldView {

    // language=Handlebars
    listTemplateContent = `
        <div class="item-list">
        {{#each itemDataList}}
            <span class="item" data-key="{{key}}"
            >{{{var viewKey ../this}}}</span>{{#unless isLast}} &nbsp;&middot;&nbsp; {{/unless}}
        {{/each}}
        </div>
        {{#unless itemDataList.length}}
        <span class="none-value">{{translate 'None'}}</span>
        {{/unless}}
    `

    // language=Handlebars
    detailTemplateContent = `
        <div class="item-list">
        {{#each itemDataList}}
            <div class="item" data-key="{{key}}">
                {{{var viewKey ../this}}}
            </div>
        {{/each}}
        </div>
        {{#unless itemDataList.length}}
        <span class="none-value">{{translate 'None'}}</span>
        {{/unless}}
    `

    // language=Handlebars
    editTemplateContent = `
        <div class="item-list">
        {{#each itemDataList}}
            <div class="item" data-key="{{key}}">
                {{{var viewKey ../this}}}
            </div>
        {{/each}}
        </div>
        <div class="add-item-container margin-top-sm">
            <a
                role="button"
                tabindex="0"
                class="add-item"
                title="{{translate 'Add'}}"
            ><span class="fas fa-plus"></span></a>
        </div>
    `

    // noinspection JSCheckFunctionSignatures
    data() {
		logger.info('>>> Entering data()');
        const data = super.data();

        data.itemDataList = this.itemKeyList.map((key, i) => {
            return {
                key: key.toString(),
                viewKey: this.composeViewKey(key),
                isLast: i === this.itemKeyList.length - 1,
            };
        });

        // noinspection JSValidateTypes
		logger.info('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.validations = [
            () => this.validateRequired(),
            () => this.validateValid(),
        ];

		logger.debug(`setup(): this.validations → ${this.validations}`);
        this.addHandler('click', '.add-item', () => this.addItem());

        this.addHandler('click', '.remove-item', (e, target) => {
            this.removeItem(parseInt(target.dataset.key));
        });
		logger.info('<<< Exiting setup()');
    }

    prepare() {
		logger.info('>>> Entering prepare()');
        this.initItems();

		logger.info('<<< Exiting prepare()');
        return this.createItemViews();
    }

    initItems() {
		logger.info('>>> Entering initItems()');
        this.itemKeyList = [];

        this.getItemListFromModel().forEach((item, i) => {
			logger.debug(`initItems(): this.itemKeyList → ${this.itemKeyList}`);
            this.itemKeyList.push(i);
        });
		logger.info('<<< Exiting initItems()');
    }

    /**
     * @returns {Promise}
     */
    createItemView(item, key) {
		logger.info(`>>> Entering createItemView(item=${item},key=${key})`);
        const viewName = this.isEditMode() ?
            'views/working-time-calendar/fields/time-ranges/item-edit' :
			logger.debug(`createItemView(item=${item},key=${key}): viewName → ${viewName}`);
            'views/working-time-calendar/fields/time-ranges/item-detail';

        return this.createView(
            this.composeViewKey(key),
            viewName,
            {
                value: item,
                selector: `.item[data-key="${key}"]`,
                key: key,
            }
        )
        .then(view => {
            this.listenTo(view, 'change', () => {
                this.trigger('change');
            });

            return view;
        });
    }

    /**
     * @returns {Promise}
     */
    createItemViews() {
		logger.info('>>> Entering createItemViews()');
        this.itemKeyList.forEach(key => {
            this.clearView(this.composeViewKey(key));
        });

        if (!this.model.has(this.name)) {
            return Promise.resolve();
        }

        const itemList = this.getItemListFromModel();
		logger.debug(`createItemViews(): itemList → ${itemList}`);

        const promiseList = [];

        this.itemKeyList.forEach((key, i) => {
            const item = itemList[i];

            const promise = this.createItemView(item, key);
			logger.debug(`createItemViews(): promise → ${promise}`);

            promiseList.push(promise);
        });

		logger.info('<<< Exiting createItemViews()');
        return Promise.all(promiseList);
    }

    /**
     * @param {string} key
     * @return {import('./time-ranges/item-edit').default}
     */
    getItemView(key) {
		logger.info(`>>> Entering getItemView(key=${key})`);
        // noinspection JSValidateTypes
		logger.info(`<<< Exiting getItemView(key=${key})`);
        return this.getView(this.composeViewKey(key));
    }

    composeViewKey(key) {
		logger.info(`>>> Entering composeViewKey(key=${key})`);
		logger.info(`<<< Exiting composeViewKey(key=${key})`);
        return `item-${key}`;
    }

    /**
     * @return {[string|null, string|null][]}
     */
    getItemListFromModel() {
		logger.info('>>> Entering getItemListFromModel()');
		logger.info('<<< Exiting getItemListFromModel()');
        return Espo.Utils.cloneDeep(this.model.get(this.name) || []);
    }

    addItem() {
		logger.info('>>> Entering addItem()');
        const itemList = this.getItemListFromModel();

		logger.debug(`addItem(): itemList → ${itemList}`);
        let value = null;

        if (itemList.length) {
            value = itemList[itemList.length - 1][1];
        }

        const item = [value, null];

        itemList.push(item);

        let key = this.itemKeyList[this.itemKeyList.length - 1];
		logger.warn(`addItem(): key → ${key}`);

        if (typeof key === 'undefined') {
            key = 0;
        }

        key++;

        this.itemKeyList.push(key);

        this.$el.find('.item-list').append(
            $('<div>')
                .addClass('item')
                .attr('data-key', key)
        );

        this.createItemView(item, key)
            .then(view => view.render())
            .then(() => {
                this.trigger('change');
            });
			logger.info('<<< Exiting addItem()');
    }

    removeItem(key) {
		logger.info(`>>> Entering removeItem(key=${key})`);
        const index = this.itemKeyList.indexOf(key);

        if (key === -1) {
            return;
        }

        const itemList = this.getItemListFromModel();
		logger.debug(`removeItem(key=${key}): itemList → ${itemList}`);

        this.itemKeyList.splice(index, 1);
        itemList.splice(index, 1);

        this.model.set(this.name, itemList, {ui: true});

        this.clearView(this.composeViewKey(key));

        this.$el.find(`.item[data-key="${key}"`).remove();

        this.trigger('change');
		logger.info(`<<< Exiting removeItem(key=${key})`);
    }

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_254 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_254} ms`);
        const itemList = [];

        this.itemKeyList.forEach(key => {
            itemList.push(
                this.getItemView(key).fetch()
            );
        });

        const data = {};

        data[this.name] = Espo.Utils.cloneDeep(itemList);

        if (data[this.name].length === 0) {
            data[this.name] = null;
        }

		logger.info('<<< Exiting fetch()');
        return data;
    }

    validateRequired() {
		logger.info('>>> Entering validateRequired()');
        if (!this.isRequired()) {
            return false;
        }

        if (this.getItemListFromModel().length) {
            return false;
        }

        const msg = this.translate('fieldIsRequired', 'messages')
            .replace('{field}', this.getLabelText());

		logger.debug(`validateRequired(): msg → ${msg}`);
        this.showValidationMessage(msg, '.add-item-container');

		logger.info('<<< Exiting validateRequired()');
        return true;
    }

    validateValid() {
		logger.info('>>> Entering validateValid()');
        if (!this.isRangesInvalid()) {
            return false;
        }

        const msg = this.translate('fieldInvalid', 'messages')
            .replace('{field}', this.getLabelText());

		logger.debug(`validateValid(): msg → ${msg}`);
        this.showValidationMessage(msg, '.add-item-container');

		logger.info('<<< Exiting validateValid()');
        return true;
    }

    isRangesInvalid() {
		logger.info('>>> Entering isRangesInvalid()');
        const itemList = this.getItemListFromModel();

		logger.debug(`isRangesInvalid(): itemList → ${itemList}`);
        for (let i = 0; i < itemList.length; i++) {
            const item = itemList[i];

            if (this.isRangeInvalid(item[0], item[1], true)) {
                return true;
            }

            if (i === 0) {
                continue;
            }

            const prevItem = itemList[i - 1];

            if (this.isRangeInvalid(prevItem[1], item[0])) {
                return true;
            }

            if (prevItem[1] === '00:00') {
                return true;
            }
        }

		logger.info('<<< Exiting isRangesInvalid()');
        return false;
    }

    /**
     * @param {string|null} from
     * @param {string|null} to
     * @param {boolean} [isRange]
     */
    isRangeInvalid(from, to, isRange = false) {
		logger.info(`>>> Entering isRangeInvalid(from=${from},to=${to},isRange=${isRange})`);
        if (from === null || to === null) {
            return true;
        }

        const fromNumber = parseFloat(from.replace(':', '.'));
		logger.debug(`isRangeInvalid(from=${from},to=${to},isRange=${isRange}): fromNumber → ${fromNumber}`);
        const toNumber = parseFloat(to.replace(':', '.'));
		logger.debug(`isRangeInvalid(from=${from},to=${to},isRange=${isRange}): toNumber → ${toNumber}`);

        if (isRange && fromNumber === toNumber && to !== '00:00') {
            return true;
        }

        if (isRange && to === '00:00' && fromNumber) {
            return false;
        }

		logger.info(`<<< Exiting isRangeInvalid(from=${from},to=${to},isRange=${isRange})`);
        return fromNumber > toNumber;
    }
}
