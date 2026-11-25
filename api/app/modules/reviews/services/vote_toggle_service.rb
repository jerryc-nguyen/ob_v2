module Reviews
  module Services
    class VoteToggleService
      ALLOWED_TYPES = %w[Post ProductReview Comment ProductCollection].freeze

      def self.call(voter:, votable_type:, votable_id:)
        normalized_type = votable_type == "ProductReview" ? "Post" : votable_type.to_s
        return { error: "Loại đối tượng vote không hợp lệ" } unless ALLOWED_TYPES.include?(votable_type.to_s)

        klass = normalized_type.constantize
        votable = normalized_type == "Post" ? Post.available.find_by(id: votable_id) : klass.find_by(id: votable_id)
        return { error: "Không tìm thấy đối tượng" } if votable.blank?

        existing = Vote.find_by(votable_type: normalized_type, votable_id: votable.id, voter: voter)
        voted = false

        ActiveRecord::Base.transaction do
          if existing.present?
            existing.destroy!
            voted = false
          else
            Vote.create!(votable_type: normalized_type, votable_id: votable.id, voter: voter, vote_flag: true, vote_weight: 1)
            voted = true
          end

          count = Vote.upvotes.where(votable_type: normalized_type, votable_id: votable.id).count
          if votable.has_attribute?(:cached_votes_up)
            votable.update_column(:cached_votes_up, count)
          elsif votable.has_attribute?(:votes_count)
            votable.update_column(:votes_count, count)
          end
        end

        count_value = votable.has_attribute?(:cached_votes_up) ? votable.cached_votes_up : votable.votes_count
        { voted: voted, votes_count: count_value }
      end
    end
  end
end
