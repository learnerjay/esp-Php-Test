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

import ArrayFieldView from 'views/fields/array';
const logger = console;

export default class extends ArrayFieldView {

    // language=Handlebars
    detailTemplateContent = `
        {{#unless isEmpty}}
            {{#each items}}
                <div
                    class="multi-enum-item-container"
                    style="{{#if strikeThrough}} text-decoration: line-through; {{/if}}"
                >{{label}}{{#if required}} *{{/if}}</div>
            {{/each}}
        {{else}}
            {{#if valueIsSet}}<span class="none-value">{{translate 'None'}}</span>
            {{else}}
                <span class="loading-value"></span>
            {{/if}}
        {{/unless}}
    `

    /**
     * @private
     * @type {string[]}
     */
    webFormNotAllowedFields

    data() {
		logger.debug('>>> Entering data()');
        /** @type {string[]|null} */
        const items = this.model.get(this.name);
		logger.debug(`data(): items → ${items}`);

        if (!items) {
            return super.data();
        }

        const dataItems = items.map(it => {
            return {
                label: this.translatedOptions[it] || it,
                strikeThrough: this.model.attributes.formEnabled && this.webFormNotAllowedFields.includes(it),
                required: this.isFieldRequired(it),
            };
        })

		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            items: dataItems,
        };
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
		logger.debug('<<< Exiting getAttributeList()');
        return [...super.getAttributeList(), 'formEnabled', 'fieldParams'];
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.webFormNotAllowedFields = [];

        super.setup();
		logger.debug(`setup(): this.webFormNotAllowedFields → ${this.webFormNotAllowedFields}`);

        this.listenTo(this.model, 'change:formEnabled', (m, v, o) => {
            if (!o.ui || !this.isDetailMode()) {
                return;
            }

            this.reRender();
        });

        this.addActionHandler('toggleRequired', (e, target) => this.toggleRequired(target.dataset.value));
		logger.debug('<<< Exiting setup()');
    }

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        this.params.options = [];
        this.translatedOptions = {};

		logger.debug(`setupOptions(): this.translatedOptions → ${this.translatedOptions}`);
        /** @type {Record.<string, Record>} */
        const fields = this.getMetadata().get(['entityDefs', 'Lead', 'fields']) || {};
		logger.debug(`setupOptions(): fields → ${fields}`);

        /** @type {string[]} */
        const ignoreFieldList = this.getMetadata()
            .get(`entityDefs.LeadCapture.fields.fieldList.ignoreFieldList`) || [];

		logger.debug(`setupOptions(): ignoreFieldList → ${ignoreFieldList}`);
        /** @type {string[]} */
        const webFormTypeList = this.getMetadata()
            .get(`entityDefs.LeadCapture.fields.fieldList.webFormFieldTypeList`) || [];

		logger.debug(`setupOptions(): webFormTypeList → ${webFormTypeList}`);
        for (const field in fields) {
            const defs = fields[field];

            if (defs.disabled || defs.utility || defs.readOnly) {
                continue;
            }

            if (ignoreFieldList.includes(field)) {
                continue;
            }

            if (!webFormTypeList.includes(defs.type)) {
                this.webFormNotAllowedFields.push(field);
            }

            this.params.options.push(field);
            this.translatedOptions[field] = this.translate(field, 'fields', 'Lead');
			logger.debug('<<< Exiting setupOptions()');
        }
    }

    getItemHtml(value) {
		logger.debug(`>>> Entering getItemHtml(value=${value})`);
        const html = super.getItemHtml(value);

		logger.debug(`getItemHtml(value=${value}): html → ${html}`);
        const div = document.createElement('div');
		logger.debug(`getItemHtml(value=${value}): div → ${div}`);
        div.innerHTML = html;

		logger.debug(`getItemHtml(value=${value}): div.innerHTML → ${div.innerHTML}`);
        /** @type {HTMLElement} */
        const item = div.querySelector('.list-group-item');
		logger.debug(`getItemHtml(value=${value}): item → ${item}`);

        const group = document.createElement('div');
		logger.debug(`getItemHtml(value=${value}): group → ${group}`);
        group.classList.add('btn-group', 'pull-right', 'item-button');

        const button = document.createElement('button');
		logger.debug(`getItemHtml(value=${value}): button → ${button}`);
        button.classList.add('btn', 'btn-link', 'btn-sm', 'dropdown-toggle');
        button.innerHTML = `<span class="caret"></span>`;
		logger.debug(`getItemHtml(value=${value}): button.innerHTML → ${button.innerHTML}`);
        button.dataset.toggle = 'dropdown';
        button.type = 'button';
		logger.debug(`getItemHtml(value=${value}): button.type → ${button.type}`);

        const ul = document.createElement('ul');
		logger.debug(`getItemHtml(value=${value}): ul → ${ul}`);
        ul.classList.add('dropdown-menu', 'pull-right');

        const li = document.createElement('li');
		logger.debug(`getItemHtml(value=${value}): li → ${li}`);
        const a = document.createElement('a');
		logger.debug(`getItemHtml(value=${value}): a → ${a}`);
        a.dataset.value = value;
        a.dataset.action = 'toggleRequired';

        a.role = 'button';
		logger.debug(`getItemHtml(value=${value}): a.role → ${a.role}`);
        a.tabIndex = 0;
		logger.debug(`getItemHtml(value=${value}): a.tabIndex → ${a.tabIndex}`);

        if (this.isFieldRequired(value)) {
            a.innerHTML += `<span class="check-icon fas fa-check pull-right"></span>`;
        }

        const textDiv = document.createElement('div');
		logger.debug(`getItemHtml(value=${value}): textDiv → ${textDiv}`);
        textDiv.textContent = this.translate('required', 'fields', 'Admin');
        a.append(textDiv);

        li.append(a);

        ul.append(li);

        group.append(button, ul);
        item.append(group);

        if (this.isFieldRequired(value)) {
            const text = div.querySelector('.text');
			logger.debug(`getItemHtml(value=${value}): text → ${text}`);

            if (text) {
                text.innerHTML += ' *';
            }
        }

		logger.debug(`<<< Exiting getItemHtml(value=${value})`);
        return div.innerHTML;
    }

    /**
     * @param {string} field
     * @return {boolean}
     */
    isFieldRequired(field) {
		logger.debug(`>>> Entering isFieldRequired(field=${field})`);
        const params = this.model.attributes.fieldParams || {};
        const fieldParams = params[field] || {};

		logger.debug(`<<< Exiting isFieldRequired(field=${field})`);
        return !!fieldParams.required;
    }

    /**
     * @private
     * @param {string} field
     */
    toggleRequired(field) {
		logger.debug(`>>> Entering toggleRequired(field=${field})`);
        const params = Espo.Utils.cloneDeep(this.model.attributes.fieldParams || {});

        if (!params[field]) {
            params[field] = {};
        }

        if (!('required' in params[field])) {
            params[field].required = false;
        }

        params[field].required = !params[field].required;

        const newParams = {};

        /** @type {string[]} */
        const fieldList = this.model.attributes.fieldList || [];

        fieldList.forEach(it => newParams[it] = params[it]);

        this.model.set('fieldParams', newParams, {ui: true});

        this.reRender();
		logger.debug(`<<< Exiting toggleRequired(field=${field})`);
    }

    addValue(value) {
		logger.debug(`>>> Entering addValue(value=${value})`);
        /** @type {string[]} */
        const items = this.model.get(this.name);
		logger.debug(`addValue(value=${value}): items → ${items}`);

        let isAdded = false;

        if (items && !items.includes(value)) {
            isAdded = true;
        }

        super.addValue(value);

        if (
            isAdded &&
            this.getMetadata().get(`entityDefs.Lead.fields.${value}.required`) &&
            !this.isFieldRequired(value)
        ) {
            this.toggleRequired(value);
			logger.debug(`<<< Exiting addValue(value=${value})`);
        }
    }
}
