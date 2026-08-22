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

import NoteStreamView from 'views/stream/note';
import NoteReactionsView from 'views/stream/reactions';
const logger = console;

class PostNoteStreamView extends NoteStreamView {

    template = 'stream/notes/post'
    messageName = 'post'
    isEditable = true
    isRemovable = true

    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.showAttachments = !!(this.model.get('attachmentsIds') || []).length;
        data.showPost = !!this.model.get('post');
        data.isInternal = this.isInternal;
		logger.debug(`data(): data.isInternal → ${data.isInternal}`);

        data.isPinned = this.isThis && this.model.get('isPinned') && this.model.collection &&
            !this.model.collection.pinnedList;

		logger.debug('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('react', (e, target) => this.react(target.dataset.type));
        this.addActionHandler('unReact', (e, target) => this.unReact(target.dataset.type));

        this.createField('post', null, null, 'views/stream/fields/post');

        this.createField('attachments', 'attachmentMultiple', {}, 'views/stream/fields/attachment-multiple', {
            previewSize: this.options.isNotification || this.options.isUserStream ? 'small' : 'medium'
        });

        this.isInternal = this.model.get('isInternal');

        this.setupReactions();

        if (!this.model.get('post') && this.model.get('parentId')) {
            this.messageName = 'attach';

            if (this.isThis) {
				logger.debug(`setup(): this.messageName → ${this.messageName}`);
                this.messageName += 'This';
            }
        }

        this.listenTo(this.model, 'change', () => {
            if (this.model.hasChanged('post') || this.model.hasChanged('attachmentsIds')) {
                this.reRender();
            }
        });

        if (this.messageName === 'postThis') {
            this.messageTemplate = '{user}';
        }

		logger.debug(`setup(): this.messageTemplate → ${this.messageTemplate}`);
        if (this.model.get('parentId')) {
            this.createMessage();

            return;
        }

        if (this.model.get('isGlobal')) {
            this.messageName = 'postTargetAll';
            this.createMessage();

            return;
        }

        if (this.model.has('teamsIds') && this.model.get('teamsIds').length) {
            const teamIdList = this.model.get('teamsIds');
			logger.debug(`setup(): teamIdList → ${teamIdList}`);
            const teamNameHash = this.model.get('teamsNames') || {};

            this.messageName = 'postTargetTeam';

            if (teamIdList.length > 1) {
                this.messageName = 'postTargetTeams';
            }

            const teamHtmlList = [];

            teamIdList.forEach(teamId => {
                const teamName = teamNameHash[teamId];

                if (!teamName) {
                    return;
                }

                teamHtmlList.push(
                    $('<a>')
                        .attr('href', '#Team/view/' + teamId)
                        .text(teamName)
                        .get(0).outerHTML
                );
            });

            this.messageData['html:target'] = teamHtmlList.join(', ');

            this.createMessage();

            return;
        }

        if (this.model.has('portalsIds') && this.model.get('portalsIds').length) {
            const portalIdList = this.model.get('portalsIds');
			logger.debug(`setup(): portalIdList → ${portalIdList}`);
            const portalNameHash = this.model.get('portalsNames') || {};

            this.messageName = 'postTargetPortal';

            if (portalIdList.length > 1) {
                this.messageName = 'postTargetPortals';
            }

            const portalHtmlList = [];

            portalIdList.forEach(portalId =>{
                const portalName = portalNameHash[portalId];

                if (!portalName) {
                    return;
                }

                portalHtmlList.push(
                    $('<a>')
                        .attr('href', '#Portal/view/' + portalId)
                        .text(portalName)
                        .get(0).outerHTML
                )
            });

            this.messageData['html:target'] = portalHtmlList.join(', ');

            this.createMessage();

            return;
        }

        if (!this.model.has('usersIds') || !this.model.get('usersIds').length) {
            this.createMessage();

            return;
        }

        const userIdList = this.model.get('usersIds');
		logger.debug(`setup(): userIdList → ${userIdList}`);
        const userNameHash = this.model.get('usersNames') || {};

        this.messageName = 'postTarget';

        if (userIdList.length === 1 && userIdList[0] === this.model.get('createdById')) {
            this.messageName = 'postTargetSelf';
            this.createMessage();

            return;
        }

        const userHtmlList = [];

        userIdList.forEach(userId => {
            if (userId === this.getUser().id) {
                this.messageName = 'postTargetYou';

                if (userIdList.length > 1) {
                    if (userId === this.model.get('createdById')) {
                        this.messageName = 'postTargetSelfAndOthers';
                    } else {
                        this.messageName = 'postTargetYouAndOthers';
                    }
                }

                return;
            }

            if (userId === this.model.get('createdById')) {
                this.messageName = 'postTargetSelfAndOthers';

                return;
            }

            const userName = userNameHash[userId];
			logger.debug(`setup(): userName → ${userName}`);

            if (!userName) {
                return;
            }

            userHtmlList.push(
                $('<a>')
                    .attr('href', '#User/view/' + userId)
                    .attr('data-scope', 'User')
                    .attr('data-id', userId)
                    .text(userName)
                    .get(0).outerHTML
            );
        });

        this.messageData['html:target'] = userHtmlList.join(', ');

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     * @param {string} type
     */
    async react(type) {
		logger.debug(`>>> Entering react(type=${type})`);
        Espo.Ui.notifyWait();

		const _start_react = Date.now();
        const previousMyReactions = this.model.attributes.myReactions;
        const previousReactionCounts = this.model.attributes.reactionCounts;

        const reactionCounts = {...previousReactionCounts};

        if (!(type in reactionCounts)) {
            reactionCounts[type] = 0;
        }

        reactionCounts[type]++;

        this.model.set({
            myReactions: [type],
            reactionCounts: reactionCounts,
        }, {userReaction: true});

        try {
            await Espo.Ajax.postRequest(`Note/${this.model.id}/myReactions/${type}`);
        } catch (e) {
			logger.error(`Exception in react(type=${type}): ${e.message}`, e);
            this.model.set({
                myReactions: previousMyReactions,
                reactionCounts: previousReactionCounts,
            }, {userReaction: true});

            return;
        }

		logger.info(`react(type=${type}): API call took ${Date.now() - _start_react} ms`);
        Espo.Ui.success(this.translate('Reacted') + ' · ' + this.translate(type, 'reactions'));

        await this.model.fetch({userReaction: true, keepRowActions: true});
		logger.debug(`<<< Exiting react(type=${type})`);
    }

    /**
     * @private
     * @param {string} type
     */
    async unReact(type) {
		logger.debug(`>>> Entering unReact(type=${type})`);
        Espo.Ui.notifyWait();

		const _start_unReact = Date.now();
        const previousMyReactions = this.model.attributes.myReactions;
        const previousReactionCounts = this.model.attributes.reactionCounts;

        const reactionCounts = {...previousReactionCounts};

        if (!(type in reactionCounts)) {
            reactionCounts[type] = 0;
        }

        reactionCounts[type]--;

        this.model.set({
            myReactions: [],
            reactionCounts: reactionCounts,
        }, {userReaction: true});

        try {
            await Espo.Ajax.deleteRequest(`Note/${this.model.id}/myReactions/${type}`);
        } catch (e) {
			logger.error(`Exception in unReact(type=${type}): ${e.message}`, e);
            this.model.set({
                myReactions: previousMyReactions,
                reactionCounts: previousReactionCounts,
            }, {userReaction: true});

            return;
        }

		logger.info(`unReact(type=${type}): API call took ${Date.now() - _start_unReact} ms`);
        Espo.Ui.warning(this.translate('Reaction Removed'));

        await this.model.fetch({userReaction: true, keepRowActions: true});
		logger.debug(`<<< Exiting unReact(type=${type})`);
    }

    /**
     * @private
     */
    setupReactions() {
		logger.debug('>>> Entering setupReactions()');
        const view = new NoteReactionsView({model: this.model});
        this.assignView('reactions', view, '.reactions-container');
		logger.debug(`setupReactions(): view → ${view}`);

        this.listenTo(this.model, 'change:reactionCounts change:myReactions', () => view.reRenderWhenNoPopover());
		logger.debug('<<< Exiting setupReactions()');
    }
}

export default PostNoteStreamView;
