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
import GridStack from 'gridstack';
const logger = console;

export default class SettingsDashboardLayoutFieldView extends BaseFieldView {

    detailTemplate = 'settings/fields/dashboard-layout/detail'
    editTemplate = 'settings/fields/dashboard-layout/edit'

    validationElementSelector = 'button[data-action="addDashlet"]'

    WIDTH_MULTIPLIER = 3
    HEIGHT_MULTIPLIER = 4

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            dashboardLayout: this.dashboardLayout,
            currentTab: this.currentTab,
            isEmpty: this.isEmpty(),
        };
    }

    /**
     * @protected
     * @return {boolean}
     */
    hasLocked() {
		logger.debug('>>> Entering hasLocked()');
		logger.debug('<<< Exiting hasLocked()');
        return this.model.entityType === 'Preferences';
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('selectTab', (e, target) => {
            const tab = parseInt(target.dataset.tab);
			logger.debug(`setup(): tab → ${tab}`);

            this.selectTab(tab);
        });

        this.addActionHandler('removeDashlet', (e, target) => {
            const id = target.dataset.id;

            this.removeDashlet(id);
        });

        this.addActionHandler('editDashlet', (e, target) => {
            const id = target.dataset.id;
			logger.debug(`setup(): id → ${id}`);
            const name = target.dataset.name;
			logger.debug(`setup(): name → ${name}`);

            this.editDashlet(id, name);
        });

        this.addActionHandler('editTabs', () => this.editTabs());

        this.addActionHandler('addDashlet', () => {
            this.createView('addDashlet', 'views/modals/add-dashlet', {
                parentType: this.model.entityType,
            }, view => {
                view.render();

                this.listenToOnce(view, 'add', name => this.addDashlet(name));
            });
        });

        this.dashboardLayout = Espo.Utils.cloneDeep(this.model.get(this.name) || []);
        this.dashletsOptions = Espo.Utils.cloneDeep(this.model.get('dashletsOptions') || {});

        if (this.hasLocked()) {
            this.dashboardLocked = this.model.get('dashboardLocked') || false;
        }

        this.listenTo(this.model, 'change', () => {
            if (this.model.hasChanged(this.name)) {
                this.dashboardLayout = Espo.Utils.cloneDeep(this.model.get(this.name) || []);
            }

            if (this.model.hasChanged('dashletsOptions')) {
                this.dashletsOptions = Espo.Utils.cloneDeep(this.model.get('dashletsOptions') || {});
            }

            if (this.model.hasChanged(this.name)) {
                if (this.dashboardLayout.length) {
                    if (this.isDetailMode()) {
                        this.selectTab(0);
                    }
                }
            }

            if (this.hasLocked()) {
                this.dashboardLocked = this.model.get('dashboardLocked') || false;
            }
        });

        this.currentTab = -1;
        this.currentTabLayout = null;
		logger.debug(`setup(): this.currentTab → ${this.currentTab}`);

        if (this.dashboardLayout.length) {
			logger.debug(`setup(): this.currentTabLayout → ${this.currentTabLayout}`);
            this.selectTab(0);
			logger.debug('<<< Exiting setup()');
        }
    }

    /**
     * @protected
     * @param {number} tab
     */
    selectTab(tab) {
		logger.debug(`>>> Entering selectTab(tab=${tab})`);
        this.currentTab = tab;
        this.setupCurrentTabLayout();

		logger.debug(`selectTab(tab=${tab}): this.currentTab → ${this.currentTab}`);
        if (this.isRendered()) {
			logger.debug(`<<< Exiting selectTab(tab=${tab})`);
            this.reRender()
                .then(() => {
                    this.$el
                        .find(`[data-action="selectTab"][data-tab="${tab}"]`)
                        .focus();
                })
        }
    }

    /**
     * @protected
     */
    setupCurrentTabLayout() {
		logger.debug('>>> Entering setupCurrentTabLayout()');
        if (!~this.currentTab) {
            this.currentTabLayout = null;
        }

		logger.debug(`setupCurrentTabLayout(): this.currentTabLayout → ${this.currentTabLayout}`);
        let tabLayout = this.dashboardLayout[this.currentTab].layout || [];

        tabLayout = GridStack.Utils.sort(tabLayout);
		logger.debug(`setupCurrentTabLayout(): tabLayout → ${tabLayout}`);

        this.currentTabLayout = tabLayout;
		logger.debug('<<< Exiting setupCurrentTabLayout()');
    }

    /**
     * @protected
     * @param {string} id
     * @param {string} name
     */
    addDashletHtml(id, name) {
		logger.debug(`>>> Entering addDashletHtml(id=${id},name=${name})`);
        const $item = this.prepareGridstackItem(id, name);

        this.grid.addWidget(
            $item.get(0),
            {
                x: 0,
                y: 0,
                w: 2 * this.WIDTH_MULTIPLIER,
                h: 2 * this.HEIGHT_MULTIPLIER,
            }
        );
		logger.debug(`<<< Exiting addDashletHtml(id=${id},name=${name})`);
    }

    /**
     * @private
     * @return {string}
     */
    generateId() {
		logger.debug('>>> Entering generateId()');
		logger.debug('<<< Exiting generateId()');
        return (Math.floor(Math.random() * 10000001)).toString();
    }

    /**
     * @protected
     * @param {string} name
     */
    addDashlet(name) {
		logger.debug(`>>> Entering addDashlet(name=${name})`);
        const id = 'd' + (Math.floor(Math.random() * 1000001)).toString();

		logger.debug(`addDashlet(name=${name}): id → ${id}`);
        if (!~this.currentTab) {
            this.dashboardLayout.push({
                name: 'My Espo',
                layout: [],
                id: this.generateId(),
            });

            this.currentTab = 0;
            this.setupCurrentTabLayout();
			logger.debug(`addDashlet(name=${name}): this.currentTab → ${this.currentTab}`);

            this.once('after:render', () => {
                setTimeout(() => {
                    this.addDashletHtml(id, name);
                    this.fetchLayout();
                }, 50);
            });

            this.reRender();
        } else {
            this.addDashletHtml(id, name);
            this.fetchLayout();
			logger.debug(`<<< Exiting addDashlet(name=${name})`);
        }
    }

    /**
     * @protected
     * @param {string} id
     */
    removeDashlet(id) {
		logger.debug(`>>> Entering removeDashlet(id=${id})`);
        const $item = this.$gridstack.find('.grid-stack-item[data-id="' + id + '"]');

        this.grid.removeWidget($item.get(0), true);

        const layout = this.dashboardLayout[this.currentTab].layout;

        layout.forEach((o, i) => {
            if (o.id === id) {
                layout.splice(i, 1);
            }
        });

        delete this.dashletsOptions[id];

        this.setupCurrentTabLayout();
		logger.debug(`<<< Exiting removeDashlet(id=${id})`);
    }

    /**
     * @protected
     */
    editTabs() {
		logger.debug('>>> Entering editTabs()');
        const options = {
            dashboardLayout: this.dashboardLayout,
            tabListIsNotRequired: true,
        };

        if (this.hasLocked()) {
            options.dashboardLocked = this.dashboardLocked;
			logger.debug(`editTabs(): options.dashboardLocked → ${options.dashboardLocked}`);
        }

        this.createView('editTabs', 'views/modals/edit-dashboard', options, view => {
            view.render();

            this.listenToOnce(view, 'after:save', data => {
                view.close();

                const dashboardLayout = [];
				logger.debug(`editTabs(): dashboardLayout → ${dashboardLayout}`);

                data.dashboardTabList.forEach(name => {
                    let layout = [];
                    let id = this.generateId();

                    this.dashboardLayout.forEach(d => {
                        if (d.name === name) {
                            layout = d.layout;
                            id = d.id;
                        }
                    });

                    if (name in data.renameMap) {
                        name = data.renameMap[name];
                    }

                    dashboardLayout.push({
                        name: name,
                        layout: layout,
                        id: id,
                    });
                });

                this.dashboardLayout = dashboardLayout;

				logger.debug(`editTabs(): this.dashboardLayout → ${this.dashboardLayout}`);
                if (this.hasLocked()) {
                    this.dashboardLocked = data.dashboardLocked;
                }

				logger.debug(`editTabs(): this.dashboardLocked → ${this.dashboardLocked}`);
                this.selectTab(0);

                this.deleteNotExistingDashletsOptions();
            });
        });
    }

    /**
     * @private
     */
    deleteNotExistingDashletsOptions() {
		logger.debug('>>> Entering deleteNotExistingDashletsOptions()');
        const idListMet = [];

        (this.dashboardLayout || []).forEach((itemTab) => {
            (itemTab.layout || []).forEach((item) => {
                idListMet.push(item.id);
            });
        });

        Object.keys(this.dashletsOptions).forEach((id) => {
            if (!~idListMet.indexOf(id)) {
                delete this.dashletsOptions[id];
				logger.debug('<<< Exiting deleteNotExistingDashletsOptions()');
            }
        });
    }

    /**
     * @protected
     * @param {string} id
     * @param {string} name
     */
    editDashlet(id, name) {
		logger.debug(`>>> Entering editDashlet(id=${id},name=${name})`);
        let options = this.dashletsOptions[id] || {};
        options = Espo.Utils.cloneDeep(options);
		logger.debug(`editDashlet(id=${id},name=${name}): options → ${options}`);

        const defaultOptions = this.getMetadata().get(['dashlets', name, 'options', 'defaults']) || {};
		logger.debug(`editDashlet(id=${id},name=${name}): defaultOptions → ${defaultOptions}`);

        Object.keys(defaultOptions).forEach((item) => {
            if (item in options) {
                return;
            }

            options[item] = Espo.Utils.cloneDeep(defaultOptions[item]);
        });

        if (!('title' in options)) {
            options.title = this.translate(name, 'dashlets');
        }

        const optionsView = this.getMetadata().get(['dashlets', name, 'options', 'view']) ||
            'views/dashlets/options/base';

        this.createView('options', optionsView, {
            name: name,
            optionsData: options,
            fields: this.getMetadata().get(['dashlets', name, 'options', 'fields']) || {},
            userId: this.model.entityType === 'Preferences' ? this.model.id : null,
        }, view => {
            view.render();

            this.listenToOnce(view, 'save', (attributes) => {
				logger.debug(`editDashlet(id=${id},name=${name}): optionsView → ${optionsView}`);
                this.dashletsOptions[id] = attributes;

                view.close();

                if ('title' in attributes) {
                    let title = attributes.title;

                    if (!title) {
                        title = this.translate(name, 'dashlets');
                    }

                    this.$el.find('[data-id="'+id+'"] .panel-title').text(title);
					logger.debug(`<<< Exiting editDashlet(id=${id},name=${name})`);
                }
            });
        });
    }

    /**
     * @protected
     */
    fetchLayout() {
		logger.debug('>>> Entering fetchLayout()');
        if (!~this.currentTab) {
            return;
        }

        this.dashboardLayout[this.currentTab].layout = _.map(this.$gridstack.find('.grid-stack-item'), el => {
            const $el = $(el);

            const x = $el.attr('gs-x');
			logger.debug(`fetchLayout(): x → ${x}`);
            const y = $el.attr('gs-y');
			logger.debug(`fetchLayout(): y → ${y}`);
            const h = $el.attr('gs-h');
			logger.debug(`fetchLayout(): h → ${h}`);
            const w = $el.attr('gs-w');

            return {
                id: $el.data('id'),
                name: $el.data('name'),
                x: x / this.WIDTH_MULTIPLIER,
                y: y / this.HEIGHT_MULTIPLIER,
                width: w / this.WIDTH_MULTIPLIER,
                height: h / this.HEIGHT_MULTIPLIER,
            };
        });

        this.setupCurrentTabLayout();
		logger.debug('<<< Exiting fetchLayout()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.currentTabLayout) {
            const $gridstack = this.$gridstack = this.$el.find('> .grid-stack');

            const grid = this.grid = GridStack.init({
                minWidth: 4,
                cellHeight: 20,
                margin: 10,
                column: 12,
                resizable: {
                    handles: 'se',
                    helper: false
                },
                disableOneColumnMode: true,
                animate: false,
                staticGrid: this.mode !== 'edit',
                disableResize: this.mode !== 'edit',
                disableDrag: this.mode !== 'edit',
            });

			logger.debug(`afterRender(): grid → ${grid}`);
            grid.removeAll();

            this.currentTabLayout.forEach((o) => {
                const $item = this.prepareGridstackItem(o.id, o.name);

                this.grid.addWidget(
                    $item.get(0),
                    {
                        x: o.x * this.WIDTH_MULTIPLIER,
                        y: o.y * this.HEIGHT_MULTIPLIER,
                        w: o.width * this.WIDTH_MULTIPLIER,
                        h: o.height * this.HEIGHT_MULTIPLIER,
                    }
                );
            });

            $gridstack.find(' .grid-stack-item').css('position', 'absolute');

            $gridstack.on('change', () => {
                this.fetchLayout();
                this.trigger('change');
            });
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * @private
     * @param {string} id
     * @param {string} name
     * @return {jQuery|JQuery}
     */
    prepareGridstackItem(id, name) {
		logger.debug(`>>> Entering prepareGridstackItem(id=${id},name=${name})`);
        const $item = $('<div>').addClass('grid-stack-item');
        let actionsHtml = '';
		logger.debug(`prepareGridstackItem(id=${id},name=${name}): actionsHtml → ${actionsHtml}`);

        if (this.isEditMode()) {
            actionsHtml +=
                $('<div>')
                    .addClass('btn-group pull-right')
                    .append(
                        $('<button>')
                            .addClass('btn btn-default')
                            .attr('data-action', 'removeDashlet')
                            .attr('data-id', id)
                            .attr('title', this.translate('Remove'))
                            .append(
                                $('<span>').addClass('fas fa-times')
                            )
                    )
                    .get(0)
                    .outerHTML;

            actionsHtml += $('<div>')
                .addClass('btn-group pull-right')
                .append(
                    $('<button>')
                        .addClass('btn btn-default')
                        .attr('data-action', 'editDashlet')
                        .attr('data-id', id)
                        .attr('data-name', name)
                        .attr('title', this.translate('Edit'))
                        .append(
                            $('<span>')
                                .addClass('fas fa-pencil-alt fa-sm')
                                .css({
                                    position: 'relative',
                                    top: '-1px',
                                })
                        )
                )
                .get(0)
                .outerHTML;
        }

        let title = this.getOption(id, 'title');
		logger.debug(`prepareGridstackItem(id=${id},name=${name}): title → ${title}`);

        if (!title) {
            title = this.translate(name, 'dashlets');
        }

        const headerHtml = $('<div>')
            .addClass('panel-heading')
            .append(actionsHtml)
            .append(
                $('<h4>').addClass('panel-title').text(title)
            )
            .get(0).outerHTML;

		logger.debug(`prepareGridstackItem(id=${id},name=${name}): headerHtml → ${headerHtml}`);
        const $container =
            $('<div>')
                .addClass('grid-stack-item-content panel panel-default')
                .append(headerHtml);

        $container.attr('data-id', id);
        $container.attr('data-name', name);
        $item.attr('data-id', id);
        $item.attr('data-name', name);
        $item.append($container);

		logger.debug(`<<< Exiting prepareGridstackItem(id=${id},name=${name})`);
        return $item;
    }

    /**
     * @param {string} id
     * @param {string} optionName
     * @return {*}
     */
    getOption(id, optionName) {
		logger.debug(`>>> Entering getOption(id=${id},optionName=${optionName})`);
        const options = (this.model.get('dashletsOptions') || {})[id] || {};

		logger.debug(`getOption(id=${id},optionName=${optionName}): options → ${options}`);
		logger.debug(`<<< Exiting getOption(id=${id},optionName=${optionName})`);
        return options[optionName];
    }

    /**
     * @protected
     * @return {boolean}
     */
    isEmpty() {
		logger.debug('>>> Entering isEmpty()');
        let isEmpty = true;

        if (this.dashboardLayout && this.dashboardLayout.length) {
            this.dashboardLayout.forEach((item) => {
                if (item.layout && item.layout.length) {
                    isEmpty = false;
                }
            });
			logger.debug('<<< Exiting isEmpty()');
        }

        return isEmpty;
    }

    validateRequired() {
		logger.debug('>>> Entering validateRequired()');
        if (!this.isRequired()) {
            return;
        }

        if (this.isEmpty()) {
            const msg = this.translate('fieldIsRequired', 'messages').replace('{field}', this.getLabelText());
			logger.debug(`validateRequired(): msg → ${msg}`);
            this.showValidationMessage(msg);

			logger.debug('<<< Exiting validateRequired()');
            return true;
        }
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = {};

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        if (!this.dashboardLayout || !this.dashboardLayout.length) {
            data[this.name] = null;
            data['dashletsOptions'] = {};

            return data;
        }

        data[this.name] = Espo.Utils.cloneDeep(this.dashboardLayout);

        data.dashletsOptions = Espo.Utils.cloneDeep(this.dashletsOptions);

        if (this.hasLocked()) {
            data.dashboardLocked = this.dashboardLocked;
			logger.debug(`fetch(): data.dashboardLocked → ${data.dashboardLocked}`);
        }

		logger.debug('<<< Exiting fetch()');
        return data;
    }
}
