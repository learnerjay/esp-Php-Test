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

/** @module views/admin/link-manager/index */

import View from 'view';
import LinkManagerEditParamsModalView from 'views/admin/link-manager/modals/edit-params';
const logger = console;

class LinkManagerIndexView extends View {

    template = 'admin/link-manager/index'

    /**
     * @type {string}
     */
    scope

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            linkDataList: this.linkDataList,
            scope: this.scope,
            isCreatable: this.isCustomizable,
        };
    }

    events = {
        /** @this LinkManagerIndexView */
        'click a[data-action="editLink"]': function (e) {
			logger.debug('>>> Entering function()');
            const link = $(e.currentTarget).data('link');

            this.editLink(link);
			logger.debug('<<< Exiting function()');
        },
        /** @this LinkManagerIndexView */
        'click button[data-action="createLink"]': function () {
            this.createLink();
        },
        /** @this LinkManagerIndexView */
        'click [data-action="removeLink"]': function (e) {
            const link = $(e.currentTarget).data('link');
			logger.debug(`function(e=${e}): link → ${link}`);

            const msg = this.translate('confirmRemoveLink', 'messages', 'EntityManager')
                .replace('{link}', link);

			logger.debug(`function(e=${e}): msg → ${msg}`);
            this.confirm(msg, () => {
                this.removeLink(link);
            });
        },
        /** @this LinkManagerIndexView */
        'keyup input[data-name="quick-search"]': function (e) {
            this.processQuickSearch(e.currentTarget.value);
        },
    }

    /**
     *
     * @param {string} type
     * @param {string} foreignType
     * @return {undefined|string}
     */
    computeRelationshipType(type, foreignType) {
		logger.debug(`>>> Entering computeRelationshipType(type=${type},foreignType=${foreignType})`);
        if (type === 'hasMany') {
            if (foreignType === 'hasMany') {
                return 'manyToMany';
            }

            if (foreignType === 'belongsTo') {
                return 'oneToMany';
            }

            return undefined;
        }

        if (type === 'belongsTo') {
            if (foreignType === 'hasMany') {
                return 'manyToOne';
            }

            if (foreignType === 'hasOne') {
                return 'oneToOneRight';
            }

            return undefined;
        }

        if (type === 'belongsToParent') {
            if (foreignType === 'hasChildren') {
                return 'childrenToParent'
            }

            return undefined;
        }

        if (type === 'hasChildren') {
            if (foreignType === 'belongsToParent') {
                return 'parentToChildren'
            }

            return undefined;
        }

        if (type === 'hasOne') {
            if (foreignType === 'belongsTo') {
			logger.debug(`<<< Exiting computeRelationshipType(type=${type},foreignType=${foreignType})`);
                return 'oneToOneLeft';
            }

            return undefined;
        }
    }

    setupLinkData() {
		logger.debug('>>> Entering setupLinkData()');
        this.linkDataList = [];

        this.isCustomizable =
            !!this.getMetadata().get(`scopes.${this.scope}.customizable`) &&
            this.getMetadata().get(`scopes.${this.scope}.entityManager.relationships`) !== false;
			logger.debug(`setupLinkData(): this.linkDataList → ${this.linkDataList}`);

        const links = /** @type {Object.<string, Record>} */
            this.getMetadata().get(`entityDefs.${this.scope}.links`);

        const linkList = Object.keys(links).sort((v1, v2) => {
		logger.debug(`setupLinkData(): linkList → ${linkList}`);
            return v1.localeCompare(v2);
        });

        linkList.forEach(link => {
            const defs = links[link];

            let type;

            let isEditable = this.isCustomizable;

            if (defs.type === 'belongsToParent') {
                type = 'childrenToParent';
            } else {
                if (!defs.entity) {
                    return;
                }

                if (defs.foreign) {
                    const foreignType = this.getMetadata().get(`entityDefs.${defs.entity}.links.${defs.foreign}.type`);
					logger.debug(`setupLinkData(): foreignType → ${foreignType}`);

                    type = this.computeRelationshipType(defs.type, foreignType);
                } else {
                    isEditable = false;

                    if (defs.relationName) {
                        type = 'manyToMany';
                    } else if (defs.type === 'belongsTo') {
                        type = 'manyToOne'
                    }
                }
            }

			logger.debug(`setupLinkData(): type → ${type}`);
            const labelEntityForeign = defs.entity ?
                this.getLanguage().translate(defs.entity, 'scopeNames') : undefined;

            const isRemovable = defs.isCustom;

            const hasEditParams = ['hasChildren', 'hasMany'].includes(defs.type) ||
                ['oneToOneLeft', 'oneToOneRight', 'oneToMany'].includes(type);
				logger.debug('<<< Exiting setupLinkData()');

            this.linkDataList.push({
                link: link,
                isCustom: defs.isCustom,
                isRemovable: isRemovable,
                customizable: defs.customizable,
                isEditable: isEditable,
                hasDropdown: isEditable || isRemovable || hasEditParams,
                hasEditParams: hasEditParams,
                type: type,
                entityForeign: defs.entity,
                entity: this.scope,
                labelEntityForeign: labelEntityForeign,
                linkForeign: defs.foreign,
                label: this.getLanguage().translate(link, 'links', this.scope),
                labelForeign: this.getLanguage().translate(defs.foreign, 'links', defs.entity),
            });
        });
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('editParams', (e, target) => this.actionEditParams(target.dataset.link));

        this.scope = this.options.scope || null;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.setupLinkData();

        this.on('after:render', () => {
            this.renderHeader();
        });
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$noData = this.$el.find('.no-data');

        this.$el.find('input[data-name="quick-search"]').focus();
		logger.debug('<<< Exiting afterRender()');
    }

    createLink() {
		logger.debug('>>> Entering createLink()');
        this.createView('edit', 'views/admin/link-manager/modals/edit', {
            scope: this.scope,
        }, view => {
            view.render();

            this.listenTo(view, 'after:save', () => {
                this.clearView('edit');

                this.setupLinkData();
                this.render();
            });

            this.listenTo(view, 'close', () => {
                this.clearView('edit');
            });
        });
		logger.debug('<<< Exiting createLink()');
    }

    editLink(link) {
		logger.debug(`>>> Entering editLink(link=${link})`);
        this.createView('edit', 'views/admin/link-manager/modals/edit', {
            scope: this.scope,
            link: link,
        }, view => {
            view.render();

            this.listenTo(view, 'after:save', () => {
                this.clearView('edit');

                this.setupLinkData();
                this.render();
            });

            this.listenTo(view, 'close', () => {
                this.clearView('edit');
            });
        });
		logger.debug(`<<< Exiting editLink(link=${link})`);
    }

    removeLink(link) {
		logger.debug(`>>> Entering removeLink(link=${link})`);
        Espo.Ajax
            .postRequest('EntityManager/action/removeLink', {
                entity: this.scope,
                link: link,
            })
            .then(() => {
                this.$el.find(`table tr[data-link="${link}"]`).remove();

                this.getMetadata().loadSkipCache().then(() => {
                    this.setupLinkData();

                    Espo.Ui.success(this.translate('Removed'), {suppress: true});

                    this.reRender();
                });
            });
    }

    renderHeader() {
		logger.debug('>>> Entering renderHeader()');
        const $header = $('#scope-header');

        if (!this.scope) {
            $header.html('');

            return;
        }

        $header
            .show()
            .html(this.getLanguage().translate(this.scope, 'scopeNames'));
			logger.debug('<<< Exiting renderHeader()');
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
            this.$el.find('table tr.link-row').removeClass('hidden');

            return;
        }

        const matchedList = [];

        const lowerCaseText = text.toLowerCase();
		logger.debug(`processQuickSearch(text=${text}): lowerCaseText → ${lowerCaseText}`);

        this.linkDataList.forEach(item => {
            let matched = false;

            const label = item.label || '';
			logger.debug(`processQuickSearch(text=${text}): label → ${label}`);
            const link = item.link || '';
			logger.debug(`processQuickSearch(text=${text}): link → ${link}`);
            const entityForeign = item.entityForeign || '';
			logger.debug(`processQuickSearch(text=${text}): entityForeign → ${entityForeign}`);
            const labelEntityForeign = item.labelEntityForeign || '';

            if (
                label.toLowerCase().indexOf(lowerCaseText) === 0 ||
                link.toLowerCase().indexOf(lowerCaseText) === 0 ||
                entityForeign.toLowerCase().indexOf(lowerCaseText) === 0 ||
                labelEntityForeign.toLowerCase().indexOf(lowerCaseText) === 0
            ) {
				logger.debug(`processQuickSearch(text=${text}): labelEntityForeign → ${labelEntityForeign}`);
                matched = true;
            }

            if (!matched) {
                const wordList = link.split(' ')
                    .concat(
                        label.split(' ')
                    )
                    .concat(
                        entityForeign.split(' ')
                    )
                    .concat(
                        labelEntityForeign.split(' ')
                    );

				logger.debug(`processQuickSearch(text=${text}): wordList → ${wordList}`);
                wordList.forEach((word) => {
                    if (word.toLowerCase().indexOf(lowerCaseText) === 0) {
                        matched = true;
                    }
                });
            }

            if (matched) {
                matchedList.push(link);
            }
        });

        if (matchedList.length === 0) {
            this.$el.find('table tr.link-row').addClass('hidden');

            $noData.removeClass('hidden');

            return;
        }

        this.linkDataList
            .map(item => item.link)
            .forEach(scope => {
                if (!~matchedList.indexOf(scope)) {
                    this.$el.find(`table tr.link-row[data-link="${scope}"]`).addClass('hidden');

                    return;
                }

                this.$el.find(`table tr.link-row[data-link="${scope}"]`).removeClass('hidden');
            });
			logger.debug(`<<< Exiting processQuickSearch(text=${text})`);
    }

    /**
     * @private
     * @param {string} link
     */
    async actionEditParams(link) {
		logger.debug(`>>> Entering actionEditParams(link=${link})`);
        const view = new LinkManagerEditParamsModalView({
            entityType: this.scope,
            link: link,
        });

		logger.debug(`actionEditParams(link=${link}): view → ${view}`);
        await this.assignView('dialog', view);
        await view.render();
		logger.debug(`<<< Exiting actionEditParams(link=${link})`);
    }
}

export default LinkManagerIndexView;
