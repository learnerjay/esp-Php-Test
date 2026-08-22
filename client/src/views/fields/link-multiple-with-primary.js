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

import LinkMultipleFieldView from 'views/fields/link-multiple';
const logger = console;

/**
 * A link-multiple field with a primary.
 */
class LinkMultipleWithPrimaryFieldView extends LinkMultipleFieldView {

    /**
     * @protected
     * @type {string}
     */
    primaryLink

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

    /**
     * @inheritDoc
     */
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
        this.primaryLink = this.options.primaryLink || this.primaryLink ||
            this.model.getFieldParam(this.name, 'primaryLink');

		logger.debug(`setup(): this.primaryLink → ${this.primaryLink}`);
        this.primaryIdAttribute = this.primaryLink + 'Id';
        this.primaryNameAttribute = this.primaryLink + 'Name';

        super.setup();
		logger.debug(`setup(): this.primaryIdAttribute → ${this.primaryIdAttribute}`);

        this.primaryId = this.model.get(this.primaryIdAttribute);
		logger.debug(`setup(): this.primaryNameAttribute → ${this.primaryNameAttribute}`);
        this.primaryName = this.model.get(this.primaryNameAttribute);

        this.listenTo(this.model, 'change:' + this.primaryIdAttribute, () => {
            this.primaryId = this.model.get(this.primaryIdAttribute);
            this.primaryName = this.model.get(this.primaryNameAttribute);
        });

        this.events['click [data-action="switchPrimary"]'] = e => {
            const $target = $(e.currentTarget);
            const id = $target.data('id');

            this.switchPrimary(id);
        };
    }

    /**
     * @protected
     * @param {string|null} id An ID.
     */
    setPrimaryId(id) {
		logger.debug(`>>> Entering setPrimaryId(id=${id})`);
        this.primaryId = id;

        this.primaryName = id ?
            this.nameHash[id] : null;
			logger.debug(`setPrimaryId(id=${id}): this.primaryName → ${this.primaryName}`);
    }

    /**
     * @protected
     */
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

    /**
     * @inheritDoc
     */
    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.isDetailMode() || this.isListMode()) {
            const itemList = [];

            if (this.primaryId) {
                itemList.push(this.getDetailLinkHtml(this.primaryId, this.primaryName));
            }

            if (!this.ids.length) {
                return;
            }

            this.ids.forEach(id => {
                if (id !== this.primaryId) {
                    itemList.push(this.getDetailLinkHtml(id));
                }
            });

			logger.debug('<<< Exiting getValueForDisplay()');
            return itemList
                .map(item => $('<div>')
                    .addClass('link-multiple-item')
                    .append(item).get(0).outerHTML)
                .join('');
        }
    }

    /**
     * @inheritDoc
     */
    deleteLink(id) {
		logger.debug(`>>> Entering deleteLink(id=${id})`);
        if (id === this.primaryId) {
            this.setPrimaryId(null);
        }

        super.deleteLink(id);
		logger.debug(`<<< Exiting deleteLink(id=${id})`);
    }

    /**
     * @inheritDoc
     */
    deleteLinkHtml(id) {
		logger.debug(`>>> Entering deleteLinkHtml(id=${id})`);
        super.deleteLinkHtml(id);

        this.managePrimaryButton();
		logger.debug(`<<< Exiting deleteLinkHtml(id=${id})`);
    }

    /**
     * @inheritDoc
     */
    addLinkHtml(id, name) {
		logger.debug(`>>> Entering addLinkHtml(id=${id},name=${name})`);
        // Do not use the `html` method to avoid XSS.

        name = name || id;

        if (this.isSearchMode()) {
            return super.addLinkHtml(id, name);
        }

        const $container = this.$el.find('.link-container');

        const $el = $('<div>')
            .addClass('form-inline clearfix ')
            .addClass('list-group-item link-with-role link-group-item-with-primary')
            .addClass('link-' + id)
            .attr('data-id', id);

        const $name = $('<div>').text(name).append('&nbsp;');

		logger.debug(`addLinkHtml(id=${id},name=${name}): name → ${name}`);
        const $remove = $('<a>')
            .attr('role', 'button')
            .attr('tabindex', '0')
            .attr('data-id', id)
            .attr('data-action', 'clearLink')
            .addClass('pull-right')
            .append(
                $('<span>').addClass('fas fa-times')
            );

        const $left = $('<div>');
        const $right = $('<div>');

        $left.append($name);
        $right.append($remove);

        $el.append($left);
        $el.append($right);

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

        $button.insertBefore($el.children().first().children().first());

        $container.append($el);

        this.managePrimaryButton();

		logger.debug(`<<< Exiting addLinkHtml(id=${id},name=${name})`);
        return $el;
    }

    /**
     * @protected
     */
    managePrimaryButton() {
		logger.debug('>>> Entering managePrimaryButton()');
        const $primary = this.$el.find('button[data-action="switchPrimary"]');

        if ($primary.length > 1) {
            $primary.removeClass('hidden');
        }
        else {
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

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting fetch()');
        return data;
    }
}

export default LinkMultipleWithPrimaryFieldView;
