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

class TabListFieldView extends ArrayFieldView {

    addItemModalView = 'views/settings/modals/tab-list-field-add'

    noGroups = false
    noDelimiters = false

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.selected.forEach(item => {
            if (item && typeof item === 'object') {
                if (!item.id) {
                    item.id = this.generateItemId();
                }
            }
        });

        this.addActionHandler('editGroup', (e, target) => {
            this.editGroup(target.dataset.value);
        })
		logger.debug('<<< Exiting setup()');
    }

    generateItemId() {
		logger.debug('>>> Entering generateItemId()');
		logger.debug('<<< Exiting generateItemId()');
        return Math.floor(Math.random() * 1000000 + 1).toString();
    }

    setupOptions() {
		logger.debug('>>> Entering setupOptions()');
        this.params.options = Object.keys(this.getMetadata().get('scopes'))
            .filter(scope => {
                if (this.getMetadata().get(`scopes.${scope}.disabled`)) {
                    return false;
                }

                if (!this.getAcl().checkScope(scope)) {
                    return false;
                }

                return this.getMetadata().get(`scopes.${scope}.tab`);
            })
            .sort((v1, v2) => {
                return this.translate(v1, 'scopeNamesPlural')
                    .localeCompare(this.translate(v2, 'scopeNamesPlural'));
            });

        if (!this.noDelimiters) {
            this.params.options.push('_delimiter_');
            this.params.options.push('_delimiter-ext_');
        }

        this.translatedOptions = {};

		logger.debug(`setupOptions(): this.translatedOptions → ${this.translatedOptions}`);
        this.params.options.forEach(item => {
            this.translatedOptions[item] = this.translate(item, 'scopeNamesPlural');
        });

        this.translatedOptions['_delimiter_'] = '. . .';
        this.translatedOptions['_delimiter-ext_'] = '. . .';
		logger.debug('<<< Exiting setupOptions()');
    }

    addValue(value) {
		logger.debug(`>>> Entering addValue(value=${value})`);
        if (value && typeof value === 'object') {
            if (!value.id) {
                value.id = this.generateItemId();
            }

            const html = this.getItemHtml(value);
			logger.debug(`addValue(value=${value}): html → ${html}`);

            this.$list.append(html);
            this.selected.push(value);

            this.trigger('change');

            return;
        }

        super.addValue(value);
		logger.debug(`<<< Exiting addValue(value=${value})`);
    }

    removeValue(value) {
		logger.debug(`>>> Entering removeValue(value=${value})`);
        const index = this.getGroupIndexById(value);

        if (~index) {
            this.$list.children(`[data-value="${value}"]`).remove();

            this.selected.splice(index, 1);
            this.trigger('change');

            return;
        }

        super.removeValue(value);
		logger.debug(`<<< Exiting removeValue(value=${value})`);
    }

    getItemHtml(value) {
		logger.debug(`>>> Entering getItemHtml(value=${value})`);
        if (value && typeof value === 'object') {
		logger.debug(`<<< Exiting getItemHtml(value=${value})`);
            return this.getGroupItemHtml(value);
        }

        return super.getItemHtml(value);
    }

    /**
     *
     * @param {{id: string, text?: string|null, type: string}} item
     * @return {string | jQuery}
     */
    getGroupItemHtml(item) {
		logger.debug(`>>> Entering getGroupItemHtml(item=${item})`);
        const labelElement = document.createElement('span');
        labelElement.textContent = item.text ?? '';
		logger.debug(`getGroupItemHtml(item=${item}): labelElement → ${labelElement}`);
		logger.debug(`getGroupItemHtml(item=${item}): labelElement.textContent → ${labelElement.textContent}`);

        let icon;

        if (item.type === 'group') {
            icon = document.createElement('span');
            icon.className = 'far fa-list-alt text-muted';
        }

		logger.debug(`getGroupItemHtml(item=${item}): icon.className → ${icon.className}`);
        if (item.type === 'url') {
            icon = document.createElement('span');
            icon.className = 'fas fa-link fa-sm text-muted';
			logger.debug(`getGroupItemHtml(item=${item}): icon → ${icon}`);
        }

        if (item.type === 'divider') {
            labelElement.classList.add('text-soft', 'text-italic');
        }

        const itemElement = document.createElement('span');
		logger.debug(`getGroupItemHtml(item=${item}): itemElement → ${itemElement}`);
        itemElement.append(labelElement);
        itemElement.className = 'text';
		logger.debug(`getGroupItemHtml(item=${item}): itemElement.className → ${itemElement.className}`);

        if (icon) {
            icon.style.marginRight = 'var(--4px)';

            itemElement.prepend(icon);
        }

        const div = document.createElement('div');
		logger.debug(`getGroupItemHtml(item=${item}): div → ${div}`);
        div.className = 'list-group-item';
        div.dataset.value = item.id;
		logger.debug(`getGroupItemHtml(item=${item}): div.className → ${div.className}`);
        div.style.cursor = 'default';

        div.append(
            (() => {
                const span = document.createElement('span');
                span.className = 'drag-handle';
                span.append(
                    (() => {
                        const span = document.createElement('span');
                        span.className = 'fas fa-grip fa-sm';
						logger.debug(`getGroupItemHtml(item=${item}): span.className → ${span.className}`);

                        return span;
                    })(),
                );

                return span;
            })(),
            (() => {
                const span = document.createElement('span');
                span.className = 'item-button'
                span.append(
                    (() => {
                        const a = document.createElement('a');
                        a.role = 'button';
                        a.tabIndex = 0;
						logger.debug(`getGroupItemHtml(item=${item}): a.role → ${a.role}`);
						logger.debug(`getGroupItemHtml(item=${item}): a.tabIndex → ${a.tabIndex}`);
                        a.dataset.value = item.id;
                        a.dataset.action = 'editGroup';
                        a.append(
                            (() => {
                                const span = document.createElement('span');
                                span.className = 'fas fa-pencil-alt fa-sm';

                                return span;
                            })(),
                        );

                        return a;
                    })(),
                )

                return span;
            })(),
            itemElement,
            (() => {
                const a = document.createElement('a');
				logger.debug(`getGroupItemHtml(item=${item}): a → ${a}`);
                a.role = 'button';
                a.tabIndex = 0;
                a.classList.add('pull-right');
                a.dataset.value = item.id;
                a.dataset.action = 'removeValue';
                a.append(
                    (() => {
                        const span = document.createElement('span');
                        span.className = 'fas fa-times'

                        return span;
                    })(),
                );

		logger.debug(`<<< Exiting getGroupItemHtml(item=${item})`);
                return a;
            })(),
        );

        return div.outerHTML;
    }

    fetchFromDom() {
		logger.debug('>>> Entering fetchFromDom()');
        const selected = [];

		logger.debug(`fetchFromDom(): selected → ${selected}`);
        this.$el.find('.list-group .list-group-item').each((i, el) => {
            const value = $(el).data('value').toString();
			logger.debug(`fetchFromDom(): value → ${value}`);
            const groupItem = this.getGroupValueById(value);
			logger.debug(`fetchFromDom(): groupItem → ${groupItem}`);

            if (groupItem) {
                selected.push(groupItem);

                return;
            }

            selected.push(value);
        });

        this.selected = selected;
		logger.debug(`fetchFromDom(): this.selected → ${this.selected}`);
    }

    getGroupIndexById(id) {
		logger.debug(`>>> Entering getGroupIndexById(id=${id})`);
        for (let i = 0; i < this.selected.length; i++) {
            const item = this.selected[i];

            if (item && typeof item === 'object') {
                if (item.id === id) {
                    return i;
                }
            }
        }

		logger.debug(`<<< Exiting getGroupIndexById(id=${id})`);
        return -1;
    }

    getGroupValueById(id) {
		logger.debug(`>>> Entering getGroupValueById(id=${id})`);
        for (const item of this.selected) {
            if (item && typeof item === 'object') {
                if (item.id === id) {
                    return item;
                }
            }
        }

		logger.debug(`<<< Exiting getGroupValueById(id=${id})`);
        return null;
    }

    editGroup(id) {
		logger.debug(`>>> Entering editGroup(id=${id})`);
        const item = Espo.Utils.cloneDeep(this.getGroupValueById(id) || {});

		logger.debug(`editGroup(id=${id}): item → ${item}`);
        const index = this.getGroupIndexById(id);
        const tabList = Espo.Utils.cloneDeep(this.selected);
		logger.debug(`editGroup(id=${id}): tabList → ${tabList}`);

        const view = {
            divider: 'views/settings/modals/edit-tab-divider',
            url: 'views/settings/modals/edit-tab-url'
        }[item.type] ||  'views/settings/modals/edit-tab-group';

        this.createView('dialog', view, {
            itemData: item,
            parentType: this.model.entityType,
        }, view => {
            view.render();

            this.listenToOnce(view, 'apply', itemData => {
                for (const a in itemData) {
                    tabList[index][a] = itemData[a];
                }

                this.model.set(this.name, tabList);

                view.close();
            });
        });
		logger.debug(`<<< Exiting editGroup(id=${id})`);
    }

    getAddItemModalOptions() {
		logger.debug('>>> Entering getAddItemModalOptions()');
		logger.debug('<<< Exiting getAddItemModalOptions()');
        return {
            ...super.getAddItemModalOptions(),
            noGroups: this.noGroups,
        };
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        const labels = this.translatedOptions || {};

        /** @var {string[]} */
        const list = this.selected.map(item => {
            if (typeof item !== 'string') {
                return ' - ' + (item.text || '?');
            }

            return labels[item] || item;
        });

        return list.map(text => {
		logger.debug('<<< Exiting getValueForDisplay()');
            return $('<div>')
                .addClass('multi-enum-item-container')
                .text(text)
                .get(0)
                .outerHTML
        }).join('');
    }
}

export default TabListFieldView;
