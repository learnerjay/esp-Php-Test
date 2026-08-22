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

import LinkMultipleWithColumnsFieldView from 'views/fields/link-multiple-with-columns';
import LinkMultipleWithPrimaryFieldView from 'views/fields/link-multiple-with-primary';
const logger = console;

/**
 * A link-multiple field with columns and a primary.
 */
class LinkMultipleWithColumnsWithPrimaryFieldView extends LinkMultipleWithColumnsFieldView {

    /**
     * @protected
     * @type {string}
     */
    primaryLink

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const list = super.getAttributeList();

		logger.debug(`getAttributeList(): list → ${list}`);
        list.push(this.primaryIdAttribute);
        list.push(this.primaryNameAttribute);

		logger.debug('<<< Exiting getAttributeList()');
        return list;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.primaryLink = this.primaryLink || this.model.getFieldParam(this.name, 'primaryLink');

        this.primaryIdAttribute = this.primaryLink + 'Id';
        this.primaryNameAttribute = this.primaryLink + 'Name';

        super.setup();

		logger.debug(`setup(): this.primaryIdAttribute → ${this.primaryIdAttribute}`);
        this.events['click [data-action="switchPrimary"]'] = e => {
            const $target = $(e.currentTarget);
            const id = $target.data('id');

            this.switchPrimary(id);
        };
		logger.debug(`setup(): this.primaryNameAttribute → ${this.primaryNameAttribute}`);

        this.primaryId = this.model.get(this.primaryIdAttribute);
        this.primaryName = this.model.get(this.primaryNameAttribute);

        this.listenTo(this.model, 'change:' + this.primaryIdAttribute, () => {
            this.primaryId = this.model.get(this.primaryIdAttribute);
            this.primaryName = this.model.get(this.primaryNameAttribute);
        });
		logger.debug('<<< Exiting setup()');
    }

    setPrimaryId(id) {
		logger.debug(`>>> Entering setPrimaryId(id=${id})`);
        this.primaryId = id;

        this.primaryName = id ?
            this.nameHash[id] : null;
			logger.debug(`setPrimaryId(id=${id}): this.primaryId → ${this.primaryId}`);
    }

    switchPrimary(id) {
		logger.debug(`>>> Entering switchPrimary(id=${id})`);
        const $switch = this.$el.find(`[data-id="${id}"][data-action="switchPrimary"]`);

        if (!$switch.hasClass('active')) {
            this.$el.find('button[data-action="switchPrimary"]')
                .removeClass('active')
                .children()
                .addClass('text-muted');

            $switch.addClass('active').children().removeClass('text-muted');

            this.setPrimaryId(id);

            this.trigger('change');
			logger.debug(`<<< Exiting switchPrimary(id=${id})`);
        }
    }

    renderLinks() {
		logger.debug('>>> Entering renderLinks()');
        if (this.primaryId) {
            this.addLinkHtml(this.primaryId, this.primaryName);
        }

        this.ids.forEach(id => {
            if (id !== this.primaryId) {
                this.addLinkHtml(id, this.nameHash[id]);
				logger.debug('<<< Exiting renderLinks()');
            }
        });
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.isDetailMode() || this.isListMode()) {
            const itemList = [];

            if (this.primaryId) {
                itemList.push(
                    this.getDetailLinkHtml(this.primaryId, this.primaryName)
                );
            }

            if (!this.ids.length) {
                return;
            }

            this.ids.forEach(id =>{
                if (id !== this.primaryId) {
                    itemList.push(
                        this.getDetailLinkHtml(id)
                    );
                }
            });

			logger.debug('<<< Exiting getValueForDisplay()');
            return itemList
                .map(item => $('<div>').append(item).addClass('link-multiple-item').get(0).outerHTML)
                .join('');
        }
    }

    deleteLink(id) {
		logger.debug(`>>> Entering deleteLink(id=${id})`);
        if (id === this.primaryId) {
            this.setPrimaryId(null);
        }

        super.deleteLink(id);
		logger.debug(`<<< Exiting deleteLink(id=${id})`);
    }

    deleteLinkHtml(id) {
		logger.debug(`>>> Entering deleteLinkHtml(id=${id})`);
        super.deleteLinkHtml(id);

        this.managePrimaryButton();
		logger.debug(`<<< Exiting deleteLinkHtml(id=${id})`);
    }

    addLinkHtml(id, name) {
		logger.debug(`>>> Entering addLinkHtml(id=${id},name=${name})`);
        name = name || id;

		logger.debug(`addLinkHtml(id=${id},name=${name}): name → ${name}`);
        if (this.isSearchMode()) {
            return super.addLinkHtml(id, name);
        }

        if (this.skipRoles) {
            return LinkMultipleWithPrimaryFieldView.prototype.addLinkHtml.call(this, id, name);
        }

        const $el = super.addLinkHtml(id, name);

        const isPrimary = (id === this.primaryId);
		logger.debug(`addLinkHtml(id=${id},name=${name}): isPrimary → ${isPrimary}`);

        const $star = $('<span>')
            .addClass('fas fa-star fa-sm')
            .addClass(!isPrimary ? 'text-muted' : '');

        const $button = $('<button>')
            .attr('type', 'button')
            .addClass('btn btn-link btn-sm pull-right hidden')
            .attr('title', this.translate('Primary'))
            .attr('data-action', 'switchPrimary')
            .attr('data-id', id)
            .append($star);

        $button.insertAfter($el.children().first().children().first());

        this.managePrimaryButton();

		logger.debug(`<<< Exiting addLinkHtml(id=${id},name=${name})`);
        return $el;
    }

    managePrimaryButton() {
		logger.debug('>>> Entering managePrimaryButton()');
        const $primary = this.$el.find('button[data-action="switchPrimary"]');

        if ($primary.length > 1) {
            $primary.removeClass('hidden');
        } else {
            $primary.addClass('hidden');
        }

        if ($primary.filter('.active').length === 0) {
            const $first = $primary.first();

            if ($first.length) {
                $first.addClass('active').children().removeClass('text-muted');

                const id = $first.data('id');
				logger.debug(`managePrimaryButton(): id → ${id}`);

                this.setPrimaryId(id);

                if (id !== this.primaryId) {
                    this.trigger('change');
					logger.debug('<<< Exiting managePrimaryButton()');
                }
            }
        }
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch = Date.now();
		logger.debug(`fetch(): data → ${data}`);
        data[this.primaryIdAttribute] = this.primaryId;
        data[this.primaryNameAttribute] = this.primaryName;

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug('<<< Exiting fetch()');
        return data;
    }
}

// noinspection JSUnusedGlobalSymbols
export default LinkMultipleWithColumnsWithPrimaryFieldView;
