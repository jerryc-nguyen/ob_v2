module Reviews
  module Operations
    class DeleteCommentOperation
      def self.call(current_user:, id:)
        comment = Comment.find_by(id: id)
        return { status: false, code: 404, data: nil, message: "Không tìm thấy bình luận" } if comment.blank?
        return { status: false, code: 403, data: nil, message: "Bạn không có quyền xóa bình luận này" } if comment.user_id != current_user.id

        commentable = comment.commentable
        comment.destroy!
        commentable.update_column(:comments_count, commentable.comments.count) if commentable.respond_to?(:comments_count)

        { status: true, code: 200, data: nil, message: "Đã xóa bình luận" }
      end
    end
  end
end
